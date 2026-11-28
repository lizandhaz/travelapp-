import AsyncStorage from '@react-native-async-storage/async-storage';

import { plain } from './knownPlaces';
import { myUserId } from './supabase';
import { tasteChanged } from './tasteEvents';

/**
 * Hotels you love (owner, Nov 2026: "I love Ikos Kissamos, but I couldn't find it or add it anywhere"): picked from the
 * hotel search on the "Hotels you love" page, or added yourself when we don't know it (`custom`). They show first on
 * their place page with "♥ You loved this", on your profile, and shape every hotel's score (lib/hotels.ts).
 * Kept on the phone for each signed-in account.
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

const key = (user: string | null) => `cova-loved-hotels:${user ?? 'signed-out'}`;
const MAX = 200;

export async function getLovedHotels(): Promise<LovedHotel[]> {
  try {
    const raw = await AsyncStorage.getItem(key(await myUserId()));
    const list = raw ? (JSON.parse(raw) as LovedHotel[]) : [];
    return Array.isArray(list) ? list.filter((h) => h && typeof h.name === 'string' && h.name.trim()) : [];
  } catch {
    return [];
  }
}

async function save(list: LovedHotel[]) {
  await AsyncStorage.setItem(key(await myUserId()), JSON.stringify(list.slice(0, MAX))).catch(() => {});
  tasteChanged();
}

const same = (a: { name: string; place: string }, b: { name: string; place: string }) => plain(a.name) === plain(b.name) && plain(a.place) === plain(b.place);

export function isLoved(list: LovedHotel[], name: string, place?: string): boolean {
  return list.some((h) => plain(h.name) === plain(name) && (place == null || plain(h.place) === plain(place)));
}

/** Love a hotel (newest first). Names are tidied and kept short. */
export async function loveHotel(h: Omit<LovedHotel, 'addedAt'>): Promise<LovedHotel[]> {
  const clean = { ...h, name: h.name.trim().replace(/\s+/g, ' ').slice(0, 120), place: h.place.trim().slice(0, 120), country: h.country.trim().slice(0, 80) };
  if (!clean.name) return getLovedHotels();
  const list = (await getLovedHotels()).filter((x) => !same(x, clean));
  const next = [{ ...clean, addedAt: new Date().toISOString() }, ...list];
  await save(next);
  return next;
}

export async function unloveHotel(name: string, place: string): Promise<LovedHotel[]> {
  const next = (await getLovedHotels()).filter((x) => !same(x, { name, place }));
  await save(next);
  return next;
}

/** Forget them on this phone (when an account is deleted). */
export async function forgetLovedHotels(user?: string | null): Promise<void> {
  await AsyncStorage.removeItem(key(user ?? (await myUserId()))).catch(() => {});
}
