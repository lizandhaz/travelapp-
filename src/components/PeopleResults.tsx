import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { colors, fonts, GUTTER } from '@/constants/theme';
import { fetchKnownPeople, findPeople } from '@/lib/findPeople';
import { personHint, plainQuery, resultsFor, type FoundPerson } from '@/lib/peopleSearch';
import { PersonFace } from './Avatar';
import { Text } from './Text';

/** A short pause while typing before asking the database (the same as Find friends). */
const PAUSE_MS = 180;
/** How many people Explore's search shows before "See all people". */
const SHOWN = 3;

/**
 * People in Explore's search (owner, 8 Dec 2026: Home's search bar says "Search a place, hotel or friend"): from two
 * letters, people you know match straight away and the database's find_people() (names, usernames, slips, privacy
 * kept; lib/findPeople.ts) takes over after a short pause. Empty when nobody matches or it can't be reached.
 */
export function usePeopleResults(query: string): FoundPerson[] {
  const [known, setKnown] = useState<FoundPerson[] | null>(null);
  const [server, setServer] = useState<{ query: string; people: FoundPerson[] } | null>(null);
  const q = plainQuery(query);
  const on = q.length >= 2;
  useEffect(() => {
    if (!on || known) return;
    fetchKnownPeople()
      .then(setKnown)
      .catch(() => setKnown([]));
  }, [on, known]);
  useEffect(() => {
    if (!on) return;
    let live = true;
    const timer = setTimeout(() => {
      findPeople(query)
        .then((people) => live && setServer({ query, people }))
        .catch(() => {});
    }, PAUSE_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [on, query]);
  return on ? resultsFor(query, known ?? [], server) : [];
}

/** "People": up to three rows (face, name, @handle, "Follows you"), then See all on Find friends. */
export function PeopleResults({ people, query }: { people: FoundPerson[]; query: string }) {
  if (!people.length) return null;
  return (
    <View style={{ paddingHorizontal: GUTTER, paddingBottom: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <Text variant="label" accessibilityRole="header">People</Text>
        {people.length > SHOWN && (
          <Pressable onPress={() => router.push({ pathname: '/find-friends', params: { q: query } })} accessibilityRole="link" hitSlop={10}>
            <Text variant="link">See all</Text>
          </Pressable>
        )}
      </View>
      {people.slice(0, SHOWN).map((p) => {
        const hint = personHint(p);
        return (
          <Pressable
            key={p.id}
            onPress={() => router.push({ pathname: '/user/[id]', params: { id: p.id } })}
            accessibilityRole="link"
            accessibilityLabel={`${p.name}, @${p.handle}${hint ? `, ${hint}` : ''}. Open their profile`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, opacity: pressed ? 0.7 : 1 })}
          >
            <PersonFace name={p.name} avatarPath={p.avatarPath} size={40} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: fonts.sansSemiBold, fontSize: 15, lineHeight: 20, color: colors.ink }}>
                {p.name}
              </Text>
              <Text variant="tiny" numberOfLines={1}>
                @{p.handle}
                {hint ? ` · ${hint}` : ''}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
