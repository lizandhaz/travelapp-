import { myUserId, supabase } from './supabase';

/**
 * Public and private profiles (owner, Nov 2026; supabase/migrations/20261203120000_public_profiles.sql).
 * Private is the default: followers see what you share. Public (18+ only) lets anyone follow you without a request,
 * and you choose, for trips, boards and stats, whether everyone or only followers see them.
 */
export type Share = 'everyone' | 'followers';
export type PrivacyChange = { is_public?: boolean; share_trips?: Share; share_boards?: Share; share_stats?: Share };

export async function updatePrivacy(change: PrivacyChange): Promise<void> {
  const me = await myUserId();
  if (!me) throw new Error('Not signed in');
  const { error } = await supabase.from('profiles').update(change).eq('id', me);
  if (error) throw new Error(/18/.test(error.message) ? 'Public profiles are for over-18s.' : 'Couldn’t save that. Try again in a moment.');
}

export type ProfileCard = {
  id: string;
  name: string;
  handle: string;
  avatarPath: string | null;
  isPublic: boolean;
  followers: number;
  following: number;
  /** me / following / requested / none */
  status: 'me' | 'following' | 'requested' | 'none';
  followsYou: boolean;
  seeTrips: boolean;
  seeBoards: boolean;
  seeStats: boolean;
  trips: number | null;
  countries: number | null;
};

type CardRow = {
  id: string; name: string; handle: string; avatar_path: string | null; is_public: boolean; followers: number; following: number;
  status: ProfileCard['status']; follows_you: boolean; see_trips: boolean; see_boards: boolean; see_stats: boolean; trips: number | null; countries: number | null;
};

/** Someone's profile card, or null if you can't see them (blocked, or an under-18 you don't know). */
export async function fetchProfileCard(userId: string): Promise<ProfileCard | null> {
  const { data, error } = await supabase.rpc('profile_card', { p_user: userId });
  if (error && /network|fetch/i.test(error.message)) throw new Error('Couldn’t connect. Check you’re online and try again.');
  const r = (data as CardRow[] | null)?.[0];
  if (error || !r) return null;
  return {
    id: r.id,
    name: r.name,
    handle: r.handle,
    avatarPath: r.avatar_path,
    isPublic: r.is_public,
    followers: Number(r.followers),
    following: Number(r.following),
    status: r.status,
    followsYou: r.follows_you,
    seeTrips: r.see_trips,
    seeBoards: r.see_boards,
    seeStats: r.see_stats,
    trips: r.trips == null ? null : Number(r.trips),
    countries: r.countries == null ? null : Number(r.countries),
  };
}

/** A handle as it will be saved: lowercase, no "@", no spaces around it. */
export const tidyHandle = (s: string) => s.trim().toLowerCase().replace(/^@+/, '');

/** Why a handle can't be used, or null when it's fine (the database checks the same rule, and whether it's taken). */
export function handleProblem(handle: string): string | null {
  const h = tidyHandle(handle);
  if (h.length < 3) return 'At least 3 characters.';
  if (h.length > 30) return 'No more than 30 characters.';
  if (!/^[a-z0-9_]+$/.test(h)) return 'Letters, numbers and underscores only, with no spaces.';
  return null;
}

/**
 * Save your name and handle (owner, Nov 2026: choose your own handle; supabase/migrations/20261208120000_choose_handle.sql).
 * The name is saved directly; the handle only through set_handle(), which says when it's taken, reserved or changed
 * too often. Only what changed is sent. Returns the handle as saved.
 */
export async function updateProfile(change: { name?: string; handle?: string }): Promise<void> {
  const me = await myUserId();
  if (!me) throw new Error('Not signed in');
  if (change.handle != null) {
    const { error } = await supabase.rpc('set_handle', { p_handle: tidyHandle(change.handle) });
    if (error) {
      const m = error.message ?? '';
      if (/HANDLE_TAKEN/.test(m)) throw new Error('That handle is taken. Try another.');
      if (/HANDLE_RESERVED/.test(m)) throw new Error('That handle isn’t available. Try another.');
      if (/HANDLE_INVALID/.test(m)) throw new Error('Handles are 3 to 30 letters, numbers or underscores.');
      if (/HANDLE_LIMIT/.test(m)) throw new Error('You’ve changed your handle a few times lately. Try again in a few weeks.');
      if (error.code === 'PGRST202' || /set_handle/.test(m)) throw new Error('Choosing a handle isn’t switched on yet. The latest database update hasn’t been run.');
      throw new Error('Couldn’t save your handle. Check you’re online and try again.');
    }
  }
  if (change.name != null) {
    const { error } = await supabase.from('profiles').update({ name: change.name.trim() }).eq('id', me);
    if (error) throw new Error('Couldn’t save your name. Check you’re online and try again.');
  }
}
