/**
 * Find friends (owner, 5 Dec 2026: a search-first screen). Pure, so it's tested (tests/peopleSearch.test.mjs).
 *
 * The database does the real search (find_people: names, usernames, accents, slips, ranking, privacy; lib/findPeople.ts).
 * While its answer is on the way, people you already know are matched here from the first letter, so something shows
 * the moment you type; then the database's list takes over, with anyone it missed that you know added after it.
 */

import { firstName } from './names';
import { matchScore, plainQuery } from './inviteSearch';

export type FollowState = 'following' | 'requested' | 'none';

export type FoundPerson = {
  id: string;
  name: string;
  handle: string;
  avatarPath: string | null;
  isPublic: boolean;
  status: FollowState;
  followsYou: boolean;
  /** How many people you follow follow them. */
  mutuals: number;
  /** One of them, for "Followed by Harriet". */
  followedBy: string | null;
};

/** Someone on your Recent list: enough to show them without asking the database. */
export type RecentPerson = Pick<FoundPerson, 'id' | 'name' | 'handle' | 'avatarPath'>;

export const MAX_RECENT = 15;

export { plainQuery };

/** "Follows you", "Followed by Harriet", "Followed by Harriet + 2 more", or nothing. */
export function personHint(p: Pick<FoundPerson, 'followsYou' | 'mutuals' | 'followedBy'>): string | null {
  if (p.followsYou) return 'Follows you';
  if (p.followedBy && p.mutuals > 0) return p.mutuals > 1 ? `Followed by ${firstName(p.followedBy)} + ${p.mutuals - 1} more` : `Followed by ${firstName(p.followedBy)}`;
  return null;
}

/** 3 = you follow each other, 2 = you follow them, 1 = they follow you. */
const closeness = (p: FoundPerson) => (p.status === 'following' && p.followsYou ? 3 : p.status === 'following' ? 2 : p.followsYou ? 1 : 0);

/**
 * People you know who match what's typed, straight away: the closest match first (whole name or username, then names
 * starting with it, then the rest), and within that the people you're closest to.
 */
export function matchKnown(typed: string, known: FoundPerson[], limit = 8): FoundPerson[] {
  const q = plainQuery(typed);
  if (!q) return [];
  return known
    .map((p) => ({ p, score: matchScore(p, q) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || closeness(b.p) - closeness(a.p) || a.p.name.localeCompare(b.p.name))
    .slice(0, limit)
    .map((x) => x.p);
}

/**
 * What to show for `typed`: the database's list once it has answered for this text (in its order), with anyone you
 * know that it didn't return added after it; until then, the people you know who match.
 */
export function resultsFor(typed: string, known: FoundPerson[], server: { query: string; people: FoundPerson[] } | null): FoundPerson[] {
  const q = plainQuery(typed);
  if (!q) return [];
  const local = matchKnown(q, known);
  if (!server || plainQuery(server.query) !== q) return local;
  const ids = new Set(server.people.map((p) => p.id));
  return [...server.people, ...local.filter((p) => !ids.has(p.id))];
}

/** Has the database answered for exactly this text? (So "No one found" never shows while it's still looking.) */
export const answeredFor = (typed: string, server: { query: string } | null) => !!server && plainQuery(server.query) === plainQuery(typed);

/** Opening someone puts them at the top of Recent, once, newest first, 15 at most. */
export function addRecent(list: RecentPerson[], p: RecentPerson): RecentPerson[] {
  const entry: RecentPerson = { id: p.id, name: p.name, handle: p.handle, avatarPath: p.avatarPath ?? null };
  return [entry, ...list.filter((x) => x.id !== p.id)].slice(0, MAX_RECENT);
}

export const removeRecent = (list: RecentPerson[], id: string) => list.filter((x) => x.id !== id);

/** A follow changed: the same person everywhere shows it (results, people you know). */
export const withStatus = (list: FoundPerson[], id: string, status: FollowState) => list.map((p) => (p.id === id ? { ...p, status } : p));
