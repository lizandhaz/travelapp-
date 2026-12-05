import { getForAccount, setForAccount, removeForAccount } from './accountStore';
import { fetchFollows } from './friends';
import { fetchMyPeople } from './friendsFeed';
import type { FollowState, FoundPerson, RecentPerson } from './peopleSearch';
import { MAX_RECENT } from './peopleSearch';
import { supabase } from './supabase';

/**
 * Find friends' data (owner, 5 Dec 2026): the search itself happens in the database (find_people,
 * supabase/migrations/20261215120000_find_friends_search.sql), and Recent is kept on the phone for each account.
 */

type Row = {
  id: string;
  handle: string;
  name: string;
  avatar_path: string | null;
  is_public: boolean;
  status: FollowState;
  follows_you: boolean;
  mutuals: number;
  followed_by: string | null;
};

const missingFunction = (e: { code?: string; message?: string }) => e.code === 'PGRST202' || /Could not find the function/i.test(e.message ?? '');

/** People for what's typed, best first. Before the database update has run, the older search (2+ letters, no extras). */
export async function findPeople(query: string): Promise<FoundPerson[]> {
  const { data, error } = await supabase.rpc('find_people', { p_query: query });
  if (!error) {
    return ((data ?? []) as Row[]).map((r) => ({
      id: r.id,
      name: r.name,
      handle: r.handle,
      avatarPath: r.avatar_path,
      isPublic: !!r.is_public,
      status: r.status,
      followsYou: !!r.follows_you,
      mutuals: Number(r.mutuals) || 0,
      followedBy: r.followed_by,
    }));
  }
  if (!missingFunction(error)) throw new Error(/network|fetch/i.test(error.message) ? 'Couldn’t search. Check you’re online.' : 'Couldn’t search just now. Please try again.');
  if (query.replace(/^\s*@/, '').trim().length < 2) return [];
  const old = await supabase.rpc('search_people_follows', { p_query: query });
  if (old.error) throw new Error('Couldn’t search just now. Please try again.');
  return ((old.data ?? []) as { id: string; handle: string; name: string; status: FollowState; follows_you: boolean }[]).map((r) => ({
    id: r.id,
    name: r.name,
    handle: r.handle,
    avatarPath: null,
    isPublic: false,
    status: r.status,
    followsYou: r.follows_you,
    mutuals: 0,
    followedBy: null,
  }));
}

/** People you follow or who follow you, with how you're connected: matched on the phone as you type. */
export async function fetchKnownPeople(): Promise<FoundPerson[]> {
  const [people, follows] = await Promise.all([fetchMyPeople(), fetchFollows()]);
  const following = new Set(follows.following.map((f) => f.userId));
  const followers = new Set(follows.followers.map((f) => f.userId));
  return people.map((p) => ({
    id: p.userId,
    name: p.name,
    handle: p.handle,
    avatarPath: p.avatarPath,
    isPublic: false,
    status: following.has(p.userId) ? 'following' : 'none',
    followsYou: followers.has(p.userId),
    mutuals: 0,
    followedBy: null,
  }));
}

const KEY = 'recentPeople';

export async function loadRecentPeople(): Promise<RecentPerson[]> {
  try {
    const raw = await getForAccount(KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list)
      ? list
          .filter((x): x is RecentPerson => !!x && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.handle === 'string')
          .slice(0, MAX_RECENT)
      : [];
  } catch {
    return [];
  }
}

export async function saveRecentPeople(list: RecentPerson[]): Promise<void> {
  await (list.length ? setForAccount(KEY, JSON.stringify(list)) : removeForAccount(KEY)).catch(() => {});
}
