import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { PersonFace } from '@/components/Avatar';
import { FollowButton } from '@/components/FollowButton';
import { CloseIcon, SearchIcon, ShareIcon } from '@/components/Icons';
import { Text } from '@/components/Text';
import { BackButton, Input, Screen } from '@/components/ui';
import { APP_NAME } from '@/constants/brand';
import { colors, GUTTER } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { fetchKnownPeople, findPeople, loadRecentPeople, saveRecentPeople } from '@/lib/findPeople';
import { follow, inviteFriends, unfollow } from '@/lib/friends';
import { addRecent, answeredFor, personHint, plainQuery, removeRecent, resultsFor, withStatus, type FoundPerson, type RecentPerson } from '@/lib/peopleSearch';

/** A short pause while typing before asking the database, so a quick typist sends one search, not one per letter. */
const PAUSE_MS = 180;

/**
 * Find friends (owner, 5 Dec 2026: "a simple search-first screen", the structure of Instagram's search, our own look).
 * A back button and one search box that's ready to type in. Empty: the people you've opened recently (× to remove one,
 * Clear all), or a calm line and Invite friends. Typing: people you know straight away, then the database's results
 * (lib/findPeople.ts: names, usernames, accents, slips, ranked, privacy kept), each with Follow / Following / Requested.
 * Tapping someone opens their profile and puts them on Recent. Your followers and following live on People.
 */
export default function FindFriends() {
  const { profile, session } = useAuth();
  const me = session?.user.id ?? '';
  // ?q= from Explore's People results ("See all").
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(q ?? '');
  // People you know, matched on the phone the moment you type; then the database's answer for what was typed.
  const [known, setKnown] = useState<FoundPerson[]>([]);
  const [server, setServer] = useState<{ query: string; people: FoundPerson[] } | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [recent, setRecent] = useState<RecentPerson[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [followError, setFollowError] = useState<string | null>(null);
  const [invited, setInvited] = useState<string | null>(null);

  useEffect(() => {
    fetchKnownPeople()
      .then(setKnown)
      .catch(() => {}); // the database search still works without them
    loadRecentPeople().then(setRecent);
  }, []);

  useEffect(() => {
    if (!plainQuery(query)) return;
    let live = true;
    const timer = setTimeout(() => {
      findPeople(query)
        .then((people) => {
          if (!live) return;
          setServer({ query, people });
          setSearchError(null);
        })
        .catch((e: Error) => live && setSearchError(e.message));
    }, PAUSE_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [query]);

  const typed = plainQuery(query);
  const results = resultsFor(query, known, server);
  const answered = answeredFor(query, server);

  function open(p: RecentPerson) {
    const next = addRecent(recent ?? [], p);
    setRecent(next);
    saveRecentPeople(next);
    router.push({ pathname: '/user/[id]', params: { id: p.id } });
  }

  function forget(id: string | null) {
    const next = id ? removeRecent(recent ?? [], id) : [];
    setRecent(next);
    saveRecentPeople(next);
  }

  async function setFollow(p: FoundPerson, on: boolean) {
    setBusy(p.id);
    setFollowError(null);
    try {
      const status = on ? await follow(p.id) : (await unfollow(p.id, me), 'none' as const);
      setServer((s) => s && { ...s, people: withStatus(s.people, p.id, status) });
      setKnown((k) => withStatus(k, p.id, status));
    } catch (e) {
      setFollowError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  async function invite() {
    setInvited((await inviteFriends(profile?.handle)) ? 'Invite ready to send.' : 'Couldn’t open sharing on this device.');
  }

  return (
    <Screen keyboard keyboardDismissMode="on-drag" stickyHeaderIndices={[0]}>
      {/* Back and the search box stay at the top while the results scroll under them. */}
      <View style={{ backgroundColor: colors.bg, paddingHorizontal: GUTTER, paddingTop: 12, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <BackButton />
        <View style={{ flex: 1 }}>
          <Input
            value={query}
            onChangeText={setQuery}
            autoFocus
            placeholder="Search by name or username"
            accessibilityLabel="Search for people by name or username"
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
            icon={<SearchIcon color={colors.muted} />}
          />
        </View>
      </View>

      <View style={{ paddingHorizontal: GUTTER }}>
        {!!followError && (
          <Text variant="small" style={{ color: colors.accentText, marginBottom: 8 }}>
            {followError}
          </Text>
        )}

        {typed ? (
          results.length > 0 ? (
            results.map((p) => (
              <PersonRow key={p.id} person={p} sub={personHint(p)} onOpen={() => open(p)}>
                {busy === p.id ? (
                  <ActivityIndicator color={colors.accent} style={{ minWidth: 96 }} />
                ) : (
                  <FollowButton name={p.name} status={p.status} onFollow={() => setFollow(p, true)} onUndo={() => setFollow(p, false)} />
                )}
              </PersonRow>
            ))
          ) : searchError && !answered ? (
            <Text variant="bodySoft" style={{ paddingVertical: 24, textAlign: 'center' }}>
              {searchError}
            </Text>
          ) : !answered ? (
            <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
          ) : (
            <View style={{ paddingTop: 28, gap: 18 }}>
              <Text variant="subheading" style={{ textAlign: 'center' }}>
                No one found for “{query.trim()}”
              </Text>
              <InviteRow title="Invite them by link" sub={`Share a link to ${APP_NAME}`} onPress={invite} note={invited} />
            </View>
          )
        ) : recent == null ? null : recent.length > 0 ? (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, marginBottom: 4 }}>
              <Text variant="subheading" accessibilityRole="header">
                Recent
              </Text>
              <Pressable onPress={() => forget(null)} accessibilityRole="button" accessibilityLabel="Clear all recent searches" hitSlop={10}>
                <Text variant="link">Clear all</Text>
              </Pressable>
            </View>
            {recent.map((p) => (
              <PersonRow key={p.id} person={p} onOpen={() => open(p)}>
                <Pressable onPress={() => forget(p.id)} accessibilityRole="button" accessibilityLabel={`Remove ${p.name} from Recent`} hitSlop={12} style={{ padding: 6 }}>
                  <CloseIcon color={colors.muted} size={18} />
                </Pressable>
              </PersonRow>
            ))}
          </View>
        ) : (
          // Nothing searched yet: a calm line, and a way to bring friends who aren't on the app yet.
          <View style={{ paddingTop: 40, gap: 28 }}>
            <Text variant="bodySoft" style={{ textAlign: 'center' }}>
              Find friends by their name or username.
            </Text>
            <InviteRow title="Invite friends" sub={`Share a link to ${APP_NAME}`} onPress={invite} note={invited} />
          </View>
        )}
      </View>
    </Screen>
  );
}

/** One person: face, name, @handle, a hint ("Followed by Harriet"), and a button on the right. Tapping opens their profile. */
function PersonRow({ person, sub, onOpen, children }: { person: RecentPerson; sub?: string | null; onOpen: () => void; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="link"
        accessibilityLabel={`${person.name}, @${person.handle}${sub ? `, ${sub}` : ''}. Open their profile`}
        style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.8 : 1 })}
      >
        <PersonFace name={person.name} avatarPath={person.avatarPath} size={46} />
        <View style={{ flex: 1 }}>
          <Text variant="strong" numberOfLines={1}>
            {person.name}
          </Text>
          <Text variant="tiny" numberOfLines={1}>
            @{person.handle}
          </Text>
          {/* The hint on its own line, so "Followed by Harriet + 2 more" is never cut off. */}
          {!!sub && (
            <Text variant="tiny" style={{ color: colors.accentText }}>
              {sub}
            </Text>
          )}
        </View>
      </Pressable>
      {children}
    </View>
  );
}

/** "Invite friends": shares a link to the app with friends who aren't on it yet. */
function InviteRow({ title, sub, onPress, note }: { title: string; sub: string; onPress: () => void; note: string | null }) {
  return (
    <View style={{ gap: 6 }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${sub}`}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, opacity: pressed ? 0.85 : 1 })}
      >
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.sageSoft, alignItems: 'center', justifyContent: 'center' }}>
          <ShareIcon color={colors.olive} size={18} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="strong">{title}</Text>
          <Text variant="tiny">{sub}</Text>
        </View>
      </Pressable>
      {!!note && (
        <Text variant="tiny" style={{ textAlign: 'center' }}>
          {note}
        </Text>
      )}
    </View>
  );
}
