/**
 * Notifications (owner, 5 Dec 2026: one simple list, called "Notifications" everywhere; they were "Postcards").
 * Pure (tests/notifications.test.mjs): turns what happened (lib/notificationsLive.ts loads it) into the rows on the
 * Notifications page, newest first, with very similar ones grouped so the list stays calm:
 *   "Harriet and 2 others liked your Corfu trip", "Harriet added 3 places to Trips with Haz", "Tom rated 2 places on
 *   your boards", "Harriet and Tom joined Ski trips", "Harriet and 3 others started following you".
 * Follow requests and board invites are never grouped: each has its own Accept / Decline.
 */

import { isSamePlace } from './boardShape';
import { firstName } from './names';
import { formatScore } from './score';

export type NoticeKind =
  | 'follow_request'
  | 'new_follower'
  | 'like'
  | 'comment'
  | 'board_invite'
  | 'board_joined'
  | 'board_added'
  | 'board_deleted'
  /** A friend rated a place that's on your Want to go or one of your boards. */
  | 'rated';

export type NoticePerson = { id: string | null; name: string; avatarPath: string | null };

/** One thing that happened, as loaded. */
export type RawNotice = {
  kind: NoticeKind;
  actor: NoticePerson;
  createdAt: string;
  tripId?: string | null;
  place?: string | null;
  body?: string | null;
  score?: number | null;
  boardId?: string | null;
  boardName?: string | null;
  /** The board is your Want to go. */
  wish?: boolean;
  /** How many things it covers ("added 3 places"). */
  count?: number;
};

/** One row on the page: the newest of its group, with everyone in it. */
export type Notice = RawNotice & {
  key: string;
  /** Newest first, each person once. */
  people: NoticePerson[];
  count: number;
  /** The places a grouped "rated" row covers. */
  places: string[];
  /** A board invite you've just accepted (it stays as a plain line). */
  joined?: boolean;
};

/** Grouped ones join up when they're within a day of the newest in the group. */
const GROUP_WINDOW_MS = 24 * 60 * 60 * 1000;

function groupKey(n: RawNotice): string | null {
  switch (n.kind) {
    case 'like':
      return `like:${n.tripId ?? n.place ?? ''}`;
    case 'new_follower':
      return 'follower';
    case 'board_joined':
      return `joined:${n.boardId ?? n.boardName ?? ''}`;
    case 'board_added':
      return `added:${n.actor.id ?? n.actor.name}:${n.boardId ?? n.boardName ?? ''}`;
    case 'rated':
      return `rated:${n.actor.id ?? n.actor.name}`;
    default:
      return null; // follow requests, invites, comments and deleted boards each stand alone
  }
}

const samePerson = (a: NoticePerson, b: NoticePerson) => (a.id && b.id ? a.id === b.id : a.name === b.name);

/** Everything as rows, newest first, with similar ones grouped. */
export function groupNotices(raw: RawNotice[]): Notice[] {
  const sorted = [...raw].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const out: Notice[] = [];
  const open = new Map<string, Notice>();
  sorted.forEach((n, i) => {
    const k = groupKey(n);
    const g = k ? open.get(k) : undefined;
    if (k && g && Date.parse(g.createdAt) - Date.parse(n.createdAt) <= GROUP_WINDOW_MS) {
      if (!g.people.some((p) => samePerson(p, n.actor))) g.people.push(n.actor);
      if (n.kind === 'rated') {
        if (n.place && !g.places.some((p) => isSamePlace({ name: p }, { name: n.place! }))) g.places.push(n.place);
        g.count = g.places.length;
      } else {
        g.count += n.count ?? 1;
      }
      return;
    }
    const row: Notice = {
      ...n,
      key: `${n.kind}:${k ?? ''}:${n.actor.id ?? n.actor.name}:${n.boardId ?? n.tripId ?? ''}:${n.createdAt}:${i}`,
      people: [n.actor],
      count: n.kind === 'rated' ? 1 : (n.count ?? 1),
      places: n.place ? [n.place] : [],
    };
    out.push(row);
    if (k) open.set(k, row);
  });
  return out;
}

/** Waiting for your answer: these stay at the top (requests) or keep their buttons (invites) until answered. */
export const isWaiting = (n: { kind: string; joined?: boolean }) => n.kind === 'follow_request' || (n.kind === 'board_invite' && !n.joined);

/** New to you: newer than when you last opened Notifications, or still waiting for an answer. */
export const isUnread = (n: { kind: string; createdAt: string; joined?: boolean }, seenAt: string | null) => isWaiting(n) || !seenAt || n.createdAt > seenAt;

/** "Harriet Godfrey" for one person, "Harriet and Tom" for two, "Harriet and 2 others" for more. */
export function whoLine(people: NoticePerson[]): string {
  if (people.length <= 1) return people[0]?.name.trim() || 'Someone';
  if (people.length === 2) return `${firstName(people[0].name)} and ${firstName(people[1].name)}`;
  return `${firstName(people[0].name)} and ${people.length - 1} others`;
}

/** What they did, after their name: "liked your Corfu trip", "added 3 places to Trips with Haz". */
export function actionLine(n: Notice): string {
  const trip = n.place ? `your ${n.place} trip` : 'your trip';
  const board = n.boardName ?? 'a board';
  switch (n.kind) {
    case 'follow_request':
      return 'asked to follow you';
    case 'new_follower':
      return 'started following you';
    case 'like':
      return `liked ${trip}`;
    case 'comment':
      return `commented on ${trip}: “${(n.body ?? '').trim()}”`;
    case 'board_invite':
      return n.joined ? `invited you to ${board}. You joined.` : `invited you to ${board}`;
    case 'board_joined':
      return `joined ${board}`;
    case 'board_added':
      return n.count > 1 ? `added ${n.count} places to ${board}` : `added a place to ${board}`;
    case 'board_deleted':
      return `deleted ${board}`;
    case 'rated': {
      if (n.places.length > 1) return `rated ${n.places.length} places on your boards`;
      const score = n.score != null ? ` ${formatScore(n.score)}` : '';
      return `rated ${n.place ?? 'a place'}${score}. It’s on your ${n.wish ? 'Want to go' : board} board.`;
    }
  }
}

/** Where tapping a row goes, or null when there's nothing to open (a deleted board). */
export function noticeHref(n: Notice): string | null {
  switch (n.kind) {
    case 'like':
    case 'comment':
      return n.tripId ? `/trip/${n.tripId}` : null;
    case 'follow_request':
    case 'new_follower':
    case 'rated':
      // One person: their profile. Several new followers: your followers list.
      if (n.people.length === 1) return n.people[0].id ? `/user/${n.people[0].id}` : null;
      return '/people?tab=followers';
    case 'board_invite':
    case 'board_joined':
    case 'board_added':
      return n.boardId ? `/list/${n.boardId}` : null;
    case 'board_deleted':
      return null;
  }
}

type TripLite = { id: string; ownerId: string; place: string; slug?: string | null; score: number; createdAt: string };
type BoardLite = { id: string; name: string; wish: boolean; items: { name: string; slug: string | null; kind: string }[] };

/**
 * Friends' trips to places on your boards: one notice per trip, naming your Want to go if it's there, else the first
 * board that has it. People are looked up by the trip's owner; trips by anyone not in `people` are left out.
 */
export function ratingNotices(trips: TripLite[], boards: BoardLite[], people: Map<string, NoticePerson>): RawNotice[] {
  const ordered = [...boards.filter((b) => b.wish), ...boards.filter((b) => !b.wish)];
  const out: RawNotice[] = [];
  for (const t of trips) {
    const actor = people.get(t.ownerId);
    if (!actor) continue;
    const board = ordered.find((b) => b.items.some((i) => i.kind === 'place' && isSamePlace({ name: i.name, slug: i.slug }, { name: t.place, slug: t.slug || null })));
    if (!board) continue;
    out.push({ kind: 'rated', actor, createdAt: t.createdAt, tripId: t.id, place: t.place, score: t.score, boardId: board.id, boardName: board.name, wish: board.wish });
  }
  return out;
}
