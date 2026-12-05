import { useEffect, useSyncExternalStore } from 'react';

import { fetchBoards } from './boards';
import { fetchBoardPostcards } from './boardSharing';
import { fetchMyPeople, slugFor } from './friendsFeed';
import { groupNotices, isUnread, isWaiting, ratingNotices, type Notice, type NoticePerson, type RawNotice } from './notifications';
import { supabase } from './supabase';

/**
 * Your real notifications (owner, 5 Dec 2026: "Notifications", once called Postcards), loaded for the Notifications
 * page and the unread count on Home's button:
 * - likes and comments on your trips, follow requests and new followers (my_postcards(), plan Step H);
 * - board invites, people joining or adding to boards you share (my_board_postcards(), shared boards);
 * - friends rating places on your Want to go or your boards (worked out here from their trips you can see).
 * Only real people: nothing here is sample content. The database keeps its older names (my_postcards, postcards_seen).
 * If a database update hasn't run yet, that part is simply empty.
 */

type Row = { kind: 'like' | 'comment' | 'follow_request' | 'new_follower'; actor_id: string; name: string; handle: string | null; avatar_path: string | null; trip_id: string | null; place: string | null; body: string | null; created_at: string };

/** Likes, comments and followers. `strict` throws on a failed load (the page says so); otherwise none (the badge). */
async function fetchActivity(strict: boolean): Promise<RawNotice[]> {
  const { data, error } = await supabase.rpc('my_postcards');
  if (error && strict) throw new Error(/network|fetch/i.test(error.message) ? 'Couldn’t connect. Check you’re online and try again.' : 'Couldn’t load your notifications. Please try again.');
  if (error) return [];
  return ((data ?? []) as Row[]).map((r) => ({
    kind: r.kind,
    actor: { id: r.actor_id, name: r.name, avatarPath: r.avatar_path },
    tripId: r.trip_id,
    place: r.place,
    body: r.body,
    createdAt: r.created_at,
  }));
}

async function fetchBoardActivity(): Promise<RawNotice[]> {
  return (await fetchBoardPostcards()).map((p) => ({
    kind: p.kind,
    actor: { id: p.actorId, name: p.name, avatarPath: p.avatarPath },
    boardId: p.boardId,
    boardName: p.boardName,
    count: p.count,
    createdAt: p.createdAt,
  }));
}

const RATING_DAYS = 90; // the same window as the rest

/** Friends' trips (last 90 days) to places on your Want to go or your boards. Quietly none if anything fails. */
async function fetchRatings(): Promise<RawNotice[]> {
  try {
    const people = await fetchMyPeople();
    if (!people.length) return [];
    const since = new Date(Date.now() - RATING_DAYS * 86400000).toISOString();
    const [trips, boards] = await Promise.all([
      supabase
        .from('trips')
        .select('id, owner_id, score, created_at, trip_stops ( position, destinations ( name ) )')
        .in(
          'owner_id',
          people.slice(0, 500).map((p) => p.userId),
        )
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(100),
      fetchBoards(),
    ]);
    if (trips.error || !boards.length) return [];
    type TripRow = { id: string; owner_id: string; score: number | string; created_at: string; trip_stops: { position: number; destinations: { name: string } | null }[] };
    const lite = (trips.data as unknown as TripRow[]).flatMap((t) => {
      const main = [...(t.trip_stops ?? [])].sort((a, b) => a.position - b.position)[0]?.destinations?.name;
      return main ? [{ id: t.id, ownerId: t.owner_id, place: main, slug: slugFor(main) || null, score: Number(t.score), createdAt: t.created_at }] : [];
    });
    const byId = new Map<string, NoticePerson>(people.map((p) => [p.userId, { id: p.userId, name: p.name, avatarPath: p.avatarPath }]));
    return ratingNotices(
      lite,
      boards.map((b) => ({ id: b.id, name: b.name, wish: b.kind === 'wish', items: b.items })),
      byId,
    );
  } catch {
    return [];
  }
}

/** Everything, grouped into rows, newest first. */
export async function fetchNotifications(strict = false): Promise<Notice[]> {
  const [activity, boards, ratings] = await Promise.all([fetchActivity(strict), fetchBoardActivity(), fetchRatings()]);
  return groupNotices([...activity, ...boards, ...ratings]);
}

/** When you last opened Notifications (null = never). */
export async function fetchSeenAt(): Promise<string | null> {
  const { data, error } = await supabase.from('postcards_seen').select('seen_at').maybeSingle();
  return error ? null : ((data as { seen_at: string } | null)?.seen_at ?? null);
}

// The unread count, shared by Home's button and the Notifications page.
let unread = 0;
const listeners = new Set<() => void>();
const setUnread = (n: number) => {
  unread = n;
  listeners.forEach((l) => l());
};

/** How many rows are new to you: newer than when you last looked, plus follow requests and board invites waiting. */
export function unreadCount(list: Notice[], seenAt: string | null): number {
  return list.filter((n) => isUnread(n, seenAt)).length;
}

/** Reloads the unread count (Home and Saved call this when they come into view). */
export async function refreshUnread(): Promise<void> {
  const [list, seenAt] = await Promise.all([fetchNotifications(), fetchSeenAt()]);
  setUnread(unreadCount(list, seenAt));
}

/** Marks everything read (opening Notifications). Follow requests and board invites still count until answered. */
export async function markNotificationsSeen(list: Notice[]): Promise<void> {
  setUnread(list.filter(isWaiting).length);
  await supabase.rpc('mark_postcards_seen');
}

/** After answering a request or an invite on the page, the count drops straight away. */
export function setUnreadWaiting(list: Notice[]): void {
  setUnread(list.filter(isWaiting).length);
}

export function useUnreadNotifications(): number {
  useEffect(() => {
    refreshUnread().catch(() => {});
  }, []);
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => unread,
  );
}
