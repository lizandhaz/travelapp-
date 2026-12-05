import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { PersonFace } from '@/components/Avatar';
import { AddPersonIcon, CloseIcon, CommentIcon, HeartIcon, PeopleIcon, PlusIcon, StarIcon } from '@/components/Icons';
import { Text } from '@/components/Text';
import { BackButton, Button, PageTitle, Screen } from '@/components/ui';
import { colors, GUTTER } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { answerBoardInvite } from '@/lib/boardSharing';
import { acceptFollower, removeFollower } from '@/lib/friends';
import { postedAgo } from '@/lib/friendsFeed';
import { actionLine, isUnread, noticeHref, whoLine, type Notice } from '@/lib/notifications';
import { fetchNotifications, fetchSeenAt, markNotificationsSeen, setUnreadWaiting } from '@/lib/notificationsLive';

/**
 * Notifications (owner, 5 Dec 2026; called Postcards until then): one simple list of real things from real people.
 * Follow requests at the top with Accept / Decline (accepted ones stay as "Harriet started following you"), then
 * everything else newest first, similar ones grouped (lib/notifications.ts). New ones have a small dot; opening the
 * page marks them read. Nothing here is sample content.
 */
export default function Notifications() {
  const { session } = useAuth();
  const myId = session?.user.id ?? '';
  const [list, setList] = useState<Notice[] | null>(null);
  // When you last opened the page, read before marking this visit, so this visit still shows what's new.
  const [seenAt, setSeenAt] = useState<string | null>(null);
  // Follow requests you accepted on this visit: they stay at the top as a plain line.
  const [accepted, setAccepted] = useState<string[]>([]);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        let loaded: [Notice[], string | null];
        try {
          loaded = await Promise.all([fetchNotifications(true), fetchSeenAt()]);
        } catch (e) {
          if (active) setFailed(e instanceof Error ? e.message : 'Couldn’t load your notifications. Please try again.');
          return;
        }
        if (!active) return;
        const [rows, seen] = loaded;
        setFailed(null);
        setList(rows);
        setSeenAt(seen);
        setAccepted([]);
        markNotificationsSeen(rows).catch(() => {});
      })();
      return () => {
        active = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- `attempt` re-runs the load when you tap Try again
    }, [attempt]),
  );

  function update(next: Notice[]) {
    setList(next);
    setUnreadWaiting(next);
  }

  async function answerRequest(n: Notice, accept: boolean) {
    const userId = n.actor.id;
    if (!userId || !list) return;
    setBusy(n.key);
    try {
      if (accept) await acceptFollower(userId);
      else await removeFollower(userId, myId);
      if (accept) setAccepted((keys) => [...keys, n.key]);
      update(accept ? list.map((x) => (x.key === n.key ? { ...x, kind: 'new_follower' } : x)) : list.filter((x) => x.key !== n.key));
    } catch {
      // Left as it was, to try again.
    } finally {
      setBusy(null);
    }
  }

  async function answerInvite(n: Notice, accept: boolean) {
    if (!n.boardId || !list) return;
    setBusy(n.key);
    try {
      await answerBoardInvite(n.boardId, accept);
      update(accept ? list.map((x) => (x.key === n.key ? { ...x, joined: true } : x)) : list.filter((x) => x.key !== n.key));
    } catch {
      // Left as it was, to try again.
    } finally {
      setBusy(null);
    }
  }

  const top = (list ?? []).filter((n) => n.kind === 'follow_request' || accepted.includes(n.key));
  const rest = (list ?? []).filter((n) => !top.includes(n));

  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 12 }}>
        <BackButton />
      </View>
      <PageTitle>
        <Text variant="title" accessibilityRole="header">
          Notifications
        </Text>
      </PageTitle>

      <View style={{ paddingHorizontal: GUTTER }}>
        {failed ? (
          <View style={{ gap: 12, alignItems: 'flex-start', paddingVertical: 8 }}>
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
          </View>
        ) : list == null ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
        ) : list.length === 0 ? (
          <Text variant="subheading" style={{ color: colors.muted, textAlign: 'center', paddingVertical: 56 }}>
            No notifications yet
          </Text>
        ) : (
          [...top, ...rest].map((n, i) => (
            <NoticeRow
              key={n.key}
              n={n}
              last={i === top.length + rest.length - 1}
              isNew={isUnread(n, seenAt)}
              busy={busy === n.key}
              onAnswer={n.kind === 'follow_request' ? (yes) => answerRequest(n, yes) : n.kind === 'board_invite' && !n.joined ? (yes) => answerInvite(n, yes) : undefined}
            />
          ))
        )}
      </View>
    </Screen>
  );
}

/** The small icon on the face: what happened. */
function KindBadge({ n }: { n: Notice }) {
  const icon = (() => {
    switch (n.kind) {
      case 'like':
        return <HeartIcon color={colors.accentDeep} filled size={13} />;
      case 'comment':
        return <CommentIcon color={colors.olive} size={13} />;
      case 'rated':
        return <StarIcon color={colors.olive} filled size={13} />;
      case 'board_invite':
        return <PeopleIcon color={colors.olive} size={13} />;
      case 'board_added':
        return <PlusIcon color={colors.olive} size={13} />;
      case 'board_deleted':
        return <CloseIcon color={colors.muted} size={12} />;
      default:
        return <AddPersonIcon color={colors.skyDeep} size={13} />; // follow requests, new followers, joining a board
    }
  })();
  return (
    <View style={{ position: 'absolute', right: -3, bottom: -3, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
      {icon}
    </View>
  );
}

/**
 * One row: the face with what happened, "<name> did this", when, and a dot while it's new. Tapping opens their profile,
 * the board or your trip. Follow requests and board invites have Accept / Decline under the words.
 */
function NoticeRow({ n, isNew, busy, last, onAnswer }: { n: Notice; isNew: boolean; busy: boolean; last: boolean; onAnswer?: (accept: boolean) => void }) {
  const who = whoLine(n.people);
  const what = actionLine(n);
  const when = postedAgo(n.createdAt);
  const href = noticeHref(n);
  const isRequest = n.kind === 'follow_request';
  return (
    <View style={{ paddingVertical: 14, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.line }}>
      <Pressable
        disabled={!href}
        onPress={() => href && router.push(href as Href)}
        accessibilityRole={href ? 'link' : 'text'}
        accessibilityLabel={`${isNew ? 'New. ' : ''}${who} ${what.replace(/\.$/, '')}. ${when}`}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.85 : 1 })}
      >
        <View>
          <PersonFace name={n.people[0]?.name ?? who} avatarPath={n.people[0]?.avatarPath ?? null} size={44} />
          <KindBadge n={n} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="body" numberOfLines={4} style={{ fontSize: 15, lineHeight: 21 }}>
            <Text variant="strong">{who}</Text> {what}
          </Text>
          <Text variant="tiny" style={{ marginTop: 2, color: isNew ? colors.accentText : colors.muted }}>
            {when}
          </Text>
        </View>
        {isNew && <View accessibilityElementsHidden importantForAccessibility="no" style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />}
      </Pressable>
      {onAnswer && (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12, marginLeft: 56 }}>
          <Button
            title="Accept"
            kind="accent"
            size="sm"
            style={{ minWidth: 104 }}
            disabled={busy}
            onPress={() => onAnswer(true)}
            accessibilityLabel={isRequest ? `Accept ${who}’s follow request` : `Accept the invite to ${n.boardName ?? 'the board'}`}
          />
          <Button
            title="Decline"
            kind="outline"
            size="sm"
            style={{ minWidth: 104 }}
            disabled={busy}
            onPress={() => onAnswer(false)}
            accessibilityLabel={isRequest ? `Decline ${who}’s follow request` : `Decline the invite to ${n.boardName ?? 'the board'}`}
          />
        </View>
      )}
    </View>
  );
}
