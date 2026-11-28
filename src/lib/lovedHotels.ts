import AsyncStorage from '@react-native-async-storage/async-storage';

import { plain } from './knownPlaces';
import { myUserId, supabase } from './supabase';
import { tasteChanged } from './tasteEvents';

/**
 * Hotels you love (owner, Nov 2026: "I love Ikos Kissamos, but I couldn't find it or add it anywhere"): picked from the
 * hotel search on the "Hotels you love" page, or added yourself when we don't know it (`custom`). They show first on
 * their place page with "♥ You loved this", on your profile, and shape every hotel's score (lib/hotels.ts).
 *
 * Saved to your account (the loved_hotels table, 20261206120000_loved_hotels.sql), so they follow you to a new phone;
 * hotels you add yourself are flagged there for the owner to review. Ones kept on this phone before that are moved up
 * the first time. If the database update hasn't run yet, they stay on the phone.
 */
export type LovedHotel = {
  name: string;
  /** The place it's in ("Crete", or what you typed for one you added). */
  place: string;
  country: string;
  /** Its place page, when we have one. */
  slug: string | null;
  /** Added by you: not in our lists yet. */
  custom: boolean;
  addedAt: string;
};

const localKey = (user: string | null) => `cova-loved-hotels:${user ?? 'signed-out'}`;
const MAX = 200;

type Row = { id: string; name: string; place_name: string; country: string; place_slug: string | null; custom: boolean; created_at: string };
const fromRow = (r: Row): LovedHotel & { id: string } => ({ id: r.id, name: r.name, place: r.place_name, country: r.country, slug: r.place_slug, custom: r.custom, addedAt: r.created_at });
const toRow = (h: Omit<LovedHotel, 'addedAt'>) => ({ name: h.name, place_name: h.place, country: h.country, place_slug: h.slug && /^[a-z0-9-]{1,60}$/.test(h.slug) ? h.slug : null, custom: h.custom });

/** The table isn't there yet (the database update hasn't run): keep using the phone. */
const missingTable = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || e.code === 'PGRST205' || /loved_hotels/.test(e.message ?? '') && /does not exist|schema cache/.test(e.message ?? ''));

async function readLocal(user: string | null): Promise<LovedHotel[]> {
  try {
    const raw = await AsyncStorage.getItem(localKey(user));
    const list = raw ? (JSON.parse(raw) as LovedHotel[]) : [];
    return Array.isArray(list) ? list.filter((h) => h && typeof h.name === 'string' && h.name.trim()) : [];
  } catch {
    return [];
  }
}
const writeLocal = (user: string | null, list: LovedHotel[]) => AsyncStorage.setItem(localKey(user), JSON.stringify(list.slice(0, MAX))).catch(() => {});

/** Your account's loved hotels, newest first (with their row ids), or null when the table isn't there yet. */
async function readAccount(user: string): Promise<(LovedHotel & { id: string })[] | null> {
  const { data, error } = await supabase.from('loved_hotels').select('id, name, place_name, country, place_slug, custom, created_at').eq('owner_id', user).order('created_at', { ascending: false }).limit(MAX);
  if (error) {
    if (missingTable(error)) return null;
    throw error;
  }
  return (data as Row[]).map(fromRow);
}

export async function getLovedHotels(): Promise<LovedHotel[]> {
  const user = await myUserId();
  const local = await readLocal(user);
  if (!user) return local;
  let account: (LovedHotel & { id: string })[] | null;
  try {
    account = await readAccount(user);
  } catch {
    return local; // offline: what this phone remembers
  }
  if (account == null) return local;
  // Move hotels loved on this phone before they were saved to accounts.
  if (local.length) {
    const fresh = local.filter((h) => !account!.some((a) => same(a, h)));
    if (fresh.length) {
      const { error } = await supabase.from('loved_hotels').insert(fresh.map(toRow));
      // A clash means it's already there; anything else, try again next time.
      if (error && error.code !== '23505') return [...local, ...account.filter((a) => !local.some((h) => same(a, h)))];
      account = (await readAccount(user).catch(() => account)) ?? account;
    }
    await AsyncStorage.removeItem(localKey(user)).catch(() => {});
  }
  return account;
}

const same = (a: { name: string; place: string }, b: { name: string; place: string }) => plain(a.name) === plain(b.name) && plain(a.place) === plain(b.place);

export function isLoved(list: LovedHotel[], name: string, place?: string): boolean {
  return list.some((h) => plain(h.name) === plain(name) && (place == null || plain(h.place) === plain(place)));
}

/**
 * Love a hotel. Names are tidied and kept short. A hotel you add yourself is flagged for review once it's saved to your
 * account. Says where it was saved ('account', or 'phone' before the database update has run).
 */
export async function loveHotel(h: Omit<LovedHotel, 'addedAt'>): Promise<'account' | 'phone'> {
  const clean = { ...h, name: h.name.trim().replace(/\s+/g, ' ').slice(0, 120), place: h.place.trim().slice(0, 120), country: h.country.trim().slice(0, 80) };
  if (!clean.name) return 'phone';
  const user = await myUserId();
  if (user) {
    const { error } = await supabase.from('loved_hotels').insert(toRow(clean));
    if (!error || error.code === '23505') {
      tasteChanged();
      return 'account';
    }
    if (!missingTable(error)) throw new Error(/200/.test(error.message) ? 'You can love up to 200 hotels.' : 'Couldn’t save that hotel. Check your connection and try again.');
  }
  const list = (await readLocal(user)).filter((x) => !same(x, clean));
  await writeLocal(user, [{ ...clean, addedAt: new Date().toISOString() }, ...list]);
  tasteChanged();
  return 'phone';
}

export async function unloveHotel(name: string, place: string): Promise<void> {
  const user = await myUserId();
  if (user) {
    const account = await readAccount(user).catch(() => null);
    const ids = (account ?? []).filter((a) => same(a, { name, place })).map((a) => a.id);
    if (ids.length) {
      const { error } = await supabase.from('loved_hotels').delete().in('id', ids).eq('owner_id', user);
      if (error && !missingTable(error)) throw new Error('Couldn’t remove that hotel. Check your connection and try again.');
    }
  }
  const local = await readLocal(user);
  if (local.some((x) => same(x, { name, place }))) await writeLocal(user, local.filter((x) => !same(x, { name, place })));
  tasteChanged();
}

/** Forget them on this phone (when an account is deleted; the account's rows go with it). */
export async function forgetLovedHotels(user?: string | null): Promise<void> {
  await AsyncStorage.removeItem(localKey(user ?? (await myUserId()))).catch(() => {});
}
