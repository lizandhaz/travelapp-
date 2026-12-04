import { router, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { Avatar } from '@/components/Avatar';
import { Face } from '@/components/BoardSharing';
import { HeartIcon, CommentIcon, AddPersonIcon, PlusIcon } from '@/components/Icons';
import { Star } from '@/components/Wordmark';
import { Text } from '@/components/Text';
import { BackButton, Button, Card, PageTitle, Screen, SectionHeader } from '@/components/ui';
import { colors, GUTTER, radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { boardPostcardLine } from '@/lib/boardPeople';
import { answerBoardInvite, fetchBoardPostcards, type BoardPostcard } from '@/lib/boardSharing';
import { acceptFollower, fetchFollows, removeFollower, type FollowRow } from '@/lib/friends';
import { postedAgo } from '@/lib/friendsFeed';
import { photos } from '@/lib/photos';
import { fetchMyPostcards, fetchSeenAt, markPostcardsSeen, postcardLine, type LivePostcard } from '@/lib/postcardsLive';
import { postcards } from '@/lib/postcards';
import { personHref } from '@/lib/samplePeople';
import { useTripPhoto } from '@/lib/useTripPhoto';

/**
 * Postcards: what the app calls notifications (product rule 4). Follow requests to answer, then likes and
 * comments on your trips and new followers (plan Step H), newest first with the new ones marked; then the
 * sample postcards about friends' trips.
 */
export default function Postcards() {
  const { session } = useAuth();
  const myId = session?.user.id ?? '';
  const [live, setLive] = useState<LivePostcard[] | null>(null);
  // Shared boards: invites to answer, joins, "Haz added 3 places…", deleted boards.
  const [boardCards, setBoardCards] = useState<BoardPostcard[]>([]);
  // A failed load says so, instead of looking like nothing has happened yet (overnight audit).
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [requests, setRequests] = useState<FollowRow[]>([]);
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        let loaded: [LivePostcard[], string | null, Awaited<ReturnType<typeof fetchFollows>> | null, BoardPostcard[]];
        try {
          loaded = await Promise.all([fetchMyPostcards(true), fetchSeenAt(), fetchFollows().catch(() => null), fetchBoardPostcards()]);
        } catch (e) {
          if (active) setFailed(e instanceof Error ? e.message : 'Couldn’t load your Postcards. Please try again.');
          return;
        }
        const [list, seen, follows, boards] = loaded;
        if (!active) return;
        setFailed(null);
        setLive(list);
        setBoardCards(boards);
        setSeenAt(seen);
        setRequests(follows?.requests ?? []);
        markPostcardsSeen(list, boards).catch(() => {});
      })();
      return () => {
        active = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- `attempt` re-runs the load when you tap Try again
    }, [attempt]),
  );

  async function answer(r: FollowRow, accept: boolean) {
    setBusy(r.userId);
    try {
      if (accept) await acceptFollower(r.userId);
      else await removeFollower(r.userId, myId);
      setRequests((list) => list.filter((x) => x.userId !== r.userId));
    } catch {
      // Leave it in the list to try again.
    } finally {
      setBusy(null);
    }
  }

  async function answerInvite(p: BoardPostcard, accept: boolean) {
    if (!p.boardId) return;
    setBusy(p.boardId);
    try {
      await answerBoardInvite(p.boardId, accept);
      setBoardCards((list) => list.filter((x) => !(x.kind === 'board_invite' && x.boardId === p.boardId)));
      if (accept) router.push(`/list/${p.boardId}`);
    } catch {
      // Leave it to try again.
    } finally {
      setBusy(null);
    }
  }

  const invites = boardCards.filter((p) => p.kind === 'board_invite');
  // Trips, followers and boards together, newest first.
  const activity: ({ board: false; p: LivePostcard } | { board: true; p: BoardPostcard })[] = [
    ...(live ?? []).filter((p) => p.kind !== 'follow_request').map((p) => ({ board: false as const, p })),
    ...boardCards.filter((p) => p.kind !== 'board_invite').map((p) => ({ board: true as const, p })),
  ].sort((a, b) => b.p.createdAt.localeCompare(a.p.createdAt));

  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 12 }}>
        <BackButton />
      </View>
      <PageTitle label="Postcards">
        <AccentTitle before="Love from" accent="friends" />
      </PageTitle>

      {requests.length > 0 && (
        <View style={{ marginBottom: 24 }}>
          <SectionHeader>Follow requests</SectionHeader>
          <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
            {requests.map((r) => (
              <Card key={r.userId} tone="cream" style={{ padding: 14, gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar name={r.name} size={42} />
                  <View style={{ flex: 1 }}>
                    <Text variant="body" style={{ fontSize: 15 }}>
                      <Text variant="strong">{r.name}</Text> asked to follow you
                    </Text>
                    <Text variant="tiny">
                      @{r.handle} · {postedAgo(r.createdAt)}
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Button title="Accept" kind="accent" size="sm" style={{ flex: 1 }} disabled={busy === r.userId} onPress={() => answer(r, true)} accessibilityLabel={`Accept ${r.name}`} />
                  <Button title="Decline" kind="outline" size="sm" style={{ flex: 1 }} disabled={busy === r.userId} onPress={() => answer(r, false)} accessibilityLabel={`Decline ${r.name}`} />
                </View>
              </Card>
            ))}
          </View>
        </View>
      )}

      {invites.length > 0 && (
        <View style={{ marginBottom: 24 }}>
          <SectionHeader>Board invites</SectionHeader>
          <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
            {invites.map((p) => (
              <Card key={`${p.boardId}`} tone="cream" style={{ padding: 14, gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Face person={p} size={42} />
                  <View style={{ flex: 1 }}>
                    <Text variant="body" style={{ fontSize: 15 }}>
                      <Text variant="strong">{p.name}</Text> invited you to <Text variant="strong">{p.boardName}</Text>
                    </Text>
                    <Text variant="tiny">{postedAgo(p.createdAt)}</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Button title="Accept" kind="accent" size="sm" style={{ flex: 1 }} disabled={busy === p.boardId} onPress={() => answerInvite(p, true)} accessibilityLabel={`Accept the invite to ${p.boardName}`} />
                  <Button title="Decline" kind="outline" size="sm" style={{ flex: 1 }} disabled={busy === p.boardId} onPress={() => answerInvite(p, false)} accessibilityLabel={`Decline the invite to ${p.boardName}`} />
                </View>
              </Card>
            ))}
          </View>
        </View>
      )}

      <SectionHeader>Your trips, boards and followers</SectionHeader>
      <View style={{ paddingHorizontal: GUTTER }}>
        {failed ? (
          <Card style={{ padding: 16, gap: 10, alignItems: 'flex-start' }}>
            <Text variant="bodySoft">{failed}</Text>
            <Button
              title="Try again"
              kind="outline"
              size="sm"
              onPress={() => {
                setFailed(null);
                setAttempt((n) => n + 1);
              }}
            />
          </Card>
        ) : live == null ? (
          <ActivityIndicator color={colors.accent} />
        ) : activity.length === 0 ? (
          // A quiet line, not a box (overnight audit: fewer boxes).
          <Text variant="bodySoft">When friends like or comment on your trips, follow you, or add to boards you share, it shows up here.</Text>
        ) : (
          activity.map((a, i) =>
            a.board ? (
              <BoardRow key={`b-${a.p.kind}-${a.p.boardId}-${a.p.createdAt}-${i}`} p={a.p} isNew={!seenAt || a.p.createdAt > seenAt} />
            ) : (
              <LiveRow key={`${a.p.kind}-${a.p.actorId}-${a.p.createdAt}-${i}`} p={a.p} isNew={!seenAt || a.p.createdAt > seenAt} />
            ),
          )
        )}
      </View>

      <View style={{ marginTop: 30 }}>
        <SectionHeader>From friends</SectionHeader>
        <View style={{ paddingHorizontal: GUTTER, gap: 2 }}>
          <Text variant="tiny" style={{ marginBottom: 6 }}>
            Examples for now, about the sample friends’ trips.
          </Text>
          {postcards.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => router.push((p.trip && personHref(p.trip.who)) || `/place/${p.slug}`)}
              accessibilityRole="link"
              accessibilityLabel={`Postcard from ${p.from}: ${p.line}. ${p.when}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}
            >
              <View style={{ width: 52, height: 52, borderRadius: radius.sm + 4, overflow: 'hidden', backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}>
                {p.photo ? <Image source={photos[p.photo]} style={{ width: 52, height: 52 }} contentFit="cover" /> : <Star size={20} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="body" style={{ fontSize: 15, lineHeight: 21 }}>
                  <Text variant="strong">{p.from}</Text> {p.line}
                </Text>
                <Text variant="tiny" style={{ marginTop: 2 }}>
                  {p.when}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </Screen>
  );
}

/** One real Postcard: their face, what happened, when; opens your trip (or your followers). */
function LiveRow({ p, isNew }: { p: LivePostcard; isNew: boolean }) {
  const face = useTripPhoto(p.avatarPath);
  const icon =
    p.kind === 'like' ? <HeartIcon color={colors.accentDeep} filled size={14} /> : p.kind === 'comment' ? <CommentIcon color={colors.olive} size={14} /> : <AddPersonIcon color={colors.skyDeep} size={14} />;
  const open = () => (p.tripId ? router.push(`/trip/${p.tripId}`) : router.push({ pathname: '/people', params: { tab: 'followers' } }));
  return (
    <Pressable
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel={`${isNew ? 'New. ' : ''}${p.name} ${postcardLine(p)}. ${postedAgo(p.createdAt)}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line, opacity: pressed ? 0.85 : 1 })}
    >
      <View>
        <Avatar name={p.name} uri={face} size={44} />
        <View style={{ position: 'absolute', right: -3, bottom: -3, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
          {icon}
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="body" numberOfLines={3} style={{ fontSize: 15, lineHeight: 21 }}>
          <Text variant="strong">{p.name}</Text> {postcardLine(p)}
        </Text>
        <Text variant="tiny" style={{ marginTop: 2 }}>
          {postedAgo(p.createdAt)}
        </Text>
      </View>
      {isNew && <View accessibilityElementsHidden style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.accent }} />}
    </Pressable>
  );
}

/** A shared board's Postcard: "Haz added 3 places to Trips with Haz" (opens the board), "Liz deleted Trips with Haz". */
function BoardRow({ p, isNew }: { p: BoardPostcard; isNew: boolean }) {
  const line = boardPostcardLine(p.kind, p.boardName, p.count);
  return (
    <Pressable
      disabled={!p.boardId}
      onPress={() => p.boardId && router.push(`/list/${p.boardId}`)}
      accessibilityRole={p.boardId ? 'link' : 'text'}
      accessibilityLabel={`${isNew ? 'New. ' : ''}${p.name} ${line}. ${postedAgo(p.createdAt)}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line, opacity: pressed ? 0.85 : 1 })}
    >
      <View>
        <Face person={p} size={44} />
        <View style={{ position: 'absolute', right: -3, bottom: -3, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
          {p.kind === 'board_joined' ? <AddPersonIcon color={colors.skyDeep} size={13} /> : <PlusIcon color={p.kind === 'board_deleted' ? colors.muted : colors.olive} size={13} />}
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="body" numberOfLines={3} style={{ fontSize: 15, lineHeight: 21 }}>
          <Text variant="strong">{p.name}</Text> {line}
        </Text>
        <Text variant="tiny" style={{ marginTop: 2 }}>
          {postedAgo(p.createdAt)}
        </Text>
      </View>
      {isNew && <View accessibilityElementsHidden style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.accent }} />}
    </Pressable>
  );
}
