import AsyncStorage from '@react-native-async-storage/async-storage';

import { myUserId } from './supabase';

/**
 * Small settings kept on the phone for each signed-in account, so two people sharing a phone don't mix (overnight
 * audit, Nov 2026: setup answers and score switches used to be one per phone, so a second account inherited them).
 * The old one-per-phone value is moved to the first account that reads it, so nothing anyone set is lost.
 */
const accountKey = (base: string, user: string | null) => `${base}:${user ?? 'signed-out'}`;

/** Who is signed in: what the caches in these settings are kept against. */
export const currentAccount = myUserId;

export async function getForAccount(base: string, user?: string | null): Promise<string | null> {
  const who = user === undefined ? await myUserId() : user;
  const key = accountKey(base, who);
  const raw = await AsyncStorage.getItem(key);
  if (raw != null || !who) return raw;
  const legacy = await AsyncStorage.getItem(base);
  if (legacy == null) return null;
  await AsyncStorage.setItem(key, legacy);
  await AsyncStorage.removeItem(base);
  return legacy;
}

export async function setForAccount(base: string, value: string, user?: string | null): Promise<void> {
  await AsyncStorage.setItem(accountKey(base, user === undefined ? await myUserId() : user), value);
}

/** Forget it for this account (and any old one-per-phone value). */
export async function removeForAccount(base: string, user?: string | null): Promise<void> {
  await AsyncStorage.multiRemove([accountKey(base, user === undefined ? await myUserId() : user), base]);
}
