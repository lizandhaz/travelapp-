import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { Avatar } from '@/components/Avatar';
import { Confirm, FollowButton, Pill } from '@/components/FollowButton';
import { SafetySheet } from '@/components/SafetySheet';
import { Text } from '@/components/Text';
import { BackButton, Button, Card, PageTitle, Screen, Segmented } from '@/components/ui';
import { colors, GUTTER } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { acceptFollower, fetchFollows, follow, removeFollower, unfollow, type Follows } from '@/lib/friends';

type Tab = 'followers' | 'following' | 'requests';

/**
 * People: your followers, who you follow, and requests (opened from the counts on You, and from Notifications). Finding
 * new people is its own search-first screen, Find friends (app/find-friends.tsx; owner, 5 Dec 2026).
 */
export default function People() {
  const { session } = useAuth();
  const me = session?.user.id ?? '';
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'followers');
  const [follows, setFollows] = useState<Follows | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchFollows()
      .then((f) => {
        setFollows(f);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  useFocusEffect(load);

  const iFollow = (id: string) => (follows?.following.some((f) => f.userId === id) ? 'following' : follows?.sent.some((f) => f.userId === id) ? 'requested' : 'none');
  const followsMe = (id: string) => !!follows?.followers.some((f) => f.userId === id);

  const [safety, setSafety] = useState<{ userId: string; name: string } | null>(null);

  async function act(key: string, job: () => Promise<unknown>) {
    setBusy(key);
    setError(null);
    try {
      await job();
      setFollows(await fetchFollows());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  const followButton = (id: string, name: string, status: 'following' | 'requested' | 'none', followsYou: boolean) => (
    <FollowButton name={name} status={status} followsYou={followsYou} backLabel onFollow={() => act(id, () => follow(id))} onUndo={() => act(id, () => unfollow(id, me))} />
  );

  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 12 }}>
        <BackButton />
      </View>
      <PageTitle
        label="People"
        right={
          <Pressable onPress={() => router.push('/find-friends')} accessibilityRole="link" hitSlop={10} style={{ paddingBottom: 6 }}>
            <Text variant="link">Find friends</Text>
          </Pressable>
        }
      >
        <AccentTitle before="Your" accent="people" />
      </PageTitle>

      <View style={{ paddingHorizontal: GUTTER, gap: 14 }}>
        {!!error && (
          <Text variant="small" style={{ color: colors.accentText }}>
            {error}
          </Text>
        )}

        <Segmented
          label="People"
          value={tab}
          onChange={setTab}
          options={[
            ['followers', `Followers ${follows?.followers.length ?? ''}`.trim()],
            ['following', `Following ${follows?.following.length ?? ''}`.trim()],
            ['requests', `Requests${follows?.requests.length ? ` ${follows.requests.length}` : ''}`],
          ]}
        />
        {/* Couldn't load (no internet): a way to try again rather than a spinner that never stops. */}
        {!follows ? (
          error ? (
            <Button title="Try again" kind="outline" size="sm" onPress={load} style={{ alignSelf: 'flex-start' }} />
          ) : (
            <ActivityIndicator color={colors.accent} />
          )
        ) : tab === 'followers' ? (
          follows.followers.length === 0 ? (
            <Text variant="bodySoft">No followers yet.</Text>
          ) : (
            follows.followers.map((f) => (
              <PersonRow key={f.userId} onOpen={() => router.push({ pathname: '/user/[id]', params: { id: f.userId } })} onMore={() => setSafety({ userId: f.userId, name: f.name })} name={f.name} handle={f.handle} busy={busy === f.userId}>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  {iFollow(f.userId) === 'none' ? followButton(f.userId, f.name, 'none', true) : null}
                  <Confirm label="Remove" confirm="Remove follower" a11y={`Remove ${f.name} as a follower`} onConfirm={() => act(f.userId, () => removeFollower(f.userId, me))} quiet />
                </View>
              </PersonRow>
            ))
          )
        ) : tab === 'following' ? (
          follows.following.length === 0 ? (
            <Text variant="bodySoft">You’re not following anyone yet. Tap Find friends to search for people.</Text>
          ) : (
            follows.following.map((f) => (
              <PersonRow key={f.userId} onOpen={() => router.push({ pathname: '/user/[id]', params: { id: f.userId } })} onMore={() => setSafety({ userId: f.userId, name: f.name })} name={f.name} handle={f.handle} sub={followsMe(f.userId) ? 'Follows you' : undefined} busy={busy === f.userId}>
                {followButton(f.userId, f.name, 'following', followsMe(f.userId))}
              </PersonRow>
            ))
          )
        ) : (
          <View style={{ gap: 10 }}>
            {follows.requests.length === 0 && follows.sent.length === 0 && <Text variant="bodySoft">No requests right now.</Text>}
            {follows.requests.map((f) => (
              <PersonRow key={f.userId} onOpen={() => router.push({ pathname: '/user/[id]', params: { id: f.userId } })} onMore={() => setSafety({ userId: f.userId, name: f.name })} name={f.name} handle={f.handle} sub="Wants to follow you" busy={busy === f.userId}>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Pill label="Accept" filled onPress={() => act(f.userId, () => acceptFollower(f.userId))} a11y={`Let ${f.name} follow you`} />
                  <Pressable onPress={() => act(f.userId, () => removeFollower(f.userId, me))} accessibilityRole="button" accessibilityLabel={`Decline ${f.name}`} hitSlop={6}>
                    <Text variant="small" style={{ color: colors.muted }}>
                      Decline
                    </Text>
                  </Pressable>
                </View>
              </PersonRow>
            ))}
            {follows.sent.length > 0 && (
              <Text variant="label" style={{ marginTop: 6 }}>
                Waiting for them to accept
              </Text>
            )}
            {follows.sent.map((f) => (
              <PersonRow key={f.userId} onOpen={() => router.push({ pathname: '/user/[id]', params: { id: f.userId } })} onMore={() => setSafety({ userId: f.userId, name: f.name })} name={f.name} handle={f.handle} busy={busy === f.userId}>
                {followButton(f.userId, f.name, 'requested', followsMe(f.userId))}
              </PersonRow>
            ))}
          </View>
        )}
      </View>
      {!!safety && (
        <SafetySheet
          target={{ userId: safety.userId, name: safety.name }}
          visible
          onClose={() => setSafety(null)}
          onBlocked={() => {
            fetchFollows().then(setFollows).catch(() => {});
          }}
        />
      )}
    </Screen>
  );
}

/** One person: picture, name, @handle, an optional line ("Follows you") and their buttons. */
function PersonRow({ name, handle, sub, busy, children, onMore, onOpen }: { name: string; handle: string; sub?: string; busy: boolean; children: React.ReactNode; onMore?: () => void; onOpen?: () => void }) {
  return (
    <Card style={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Pressable onPress={onOpen} disabled={!onOpen} accessibilityRole="link" accessibilityLabel={`${name}, @${handle}. Open their profile`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={name} size={44} />
        <View style={{ flex: 1 }}>
          <Text variant="strong" numberOfLines={1}>
            {name}
          </Text>
          <Text variant="tiny" numberOfLines={1}>
            @{handle}
            {sub ? ` · ${sub}` : ''}
          </Text>
        </View>
      </Pressable>
      {busy ? <ActivityIndicator color={colors.accent} /> : children}
      {!!onMore && (
        <Pressable onPress={onMore} accessibilityRole="button" accessibilityLabel={`Report or block ${name}`} hitSlop={10} style={{ paddingHorizontal: 2 }}>
          <Text style={{ fontSize: 18, color: colors.muted, letterSpacing: 1 }}>•••</Text>
        </Pressable>
      )}
    </Card>
  );
}
