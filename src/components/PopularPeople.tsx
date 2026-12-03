import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { colors, fonts, radius } from '@/constants/theme';
import { follow } from '@/lib/friends';
import { exampleSuggestions, rankSuggestions, type RankedSuggestion } from '@/lib/suggest';
import { fetchSuggestedPeople } from '@/lib/suggestedPeople';
import { useTaste } from '@/lib/taste';
import { useTripPhoto } from '@/lib/useTripPhoto';
import { Avatar } from './Avatar';
import { Row } from './cards';
import { Text } from './Text';
import { ExampleTag } from './ui';

/**
 * Popular people in Home's feed while you follow nobody (owner, 1 Dec 2026; no title since 3 Dec): people with taste like yours who are
 * popular here, each with the truest reason ("Also loves beaches and islands", "12 followers", "Follows you") and a
 * Follow button. Real people are public adults only (the database's suggested_people()); until there are any, the
 * example friends, each card marked EXAMPLE (following them only shows on this screen, like their example profiles).
 */
export function PopularPeople() {
  const t = useTaste();
  const [people, setPeople] = useState<RankedSuggestion[] | null>(null);
  const me = { tags: t.profile.tags, confidence: t.profile.confidence };
  const key = JSON.stringify(me);
  useEffect(() => {
    let live = true;
    const { tags, confidence } = JSON.parse(key) as typeof me;
    fetchSuggestedPeople()
      .catch(() => [])
      .then((real) => live && setPeople(rankSuggestions(real.length ? real : exampleSuggestions(), { tags, confidence }, 10)));
    return () => {
      live = false;
    };
  }, [key]);
  if (!people?.length) return null;
  // No title (owner, 3 Dec 2026): just the row of people under "Your feed".
  return (
    <View style={{ marginTop: 10, marginBottom: 10 }}>
      <Row>
        {people.map((p) => (
          <PersonCard key={p.id} person={p} />
        ))}
      </Row>
    </View>
  );
}

function PersonCard({ person: p }: { person: RankedSuggestion }) {
  const uri = useTripPhoto(p.avatarPath);
  const [state, setState] = useState<'none' | 'busy' | 'following' | 'requested'>('none');
  const profile = p.example ? `/person/${p.id}` : `/user/${p.id}`;
  const onFollow = async () => {
    if (state !== 'none') return;
    if (p.example) return setState('following');
    setState('busy');
    try {
      setState(await follow(p.id));
    } catch {
      setState('none');
    }
  };
  const done = state === 'following' || state === 'requested';
  return (
    <Pressable
      onPress={() => router.push(profile as never)}
      accessibilityRole="link"
      accessibilityLabel={`${p.name}${p.handle ? `, @${p.handle}` : ''}. ${p.reason}. Open their profile`}
      style={({ pressed }) => ({ width: 150, alignItems: 'center', gap: 4, paddingTop: p.example ? 30 : 16, paddingBottom: 16, paddingHorizontal: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, opacity: pressed ? 0.85 : 1 })}
    >
      {p.example && (
        <View style={{ position: 'absolute', top: 8, right: 8 }}>
          <ExampleTag />
        </View>
      )}
      <Avatar name={p.name} uri={uri} size={56} />
      <Text numberOfLines={1} style={{ fontFamily: fonts.sansBold, fontSize: 15, lineHeight: 20, color: colors.ink, marginTop: 6 }}>
        {p.name}
      </Text>
      {!!p.handle && (
        <Text variant="tiny" numberOfLines={1}>
          @{p.handle}
        </Text>
      )}
      <Text variant="tiny" numberOfLines={2} style={{ textAlign: 'center', minHeight: 32, color: colors.ink, marginTop: 2 }}>
        {p.reason}
      </Text>
      <Pressable
        onPress={onFollow}
        disabled={state !== 'none'}
        accessibilityRole="button"
        accessibilityLabel={done ? (state === 'following' ? `Following ${p.name}` : `Asked to follow ${p.name}`) : `Follow ${p.name}`}
        hitSlop={6}
        style={{ marginTop: 8, alignSelf: 'stretch', alignItems: 'center', paddingVertical: 8, borderRadius: radius.pill, backgroundColor: done ? colors.card : colors.action, borderWidth: 1, borderColor: done ? colors.line : colors.action }}
      >
        <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 14, color: done ? colors.ink : colors.onDark }}>
          {state === 'following' ? 'Following' : state === 'requested' ? 'Requested' : state === 'busy' ? '…' : 'Follow'}
        </Text>
      </Pressable>
    </Pressable>
  );
}
