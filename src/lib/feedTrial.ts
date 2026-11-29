import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * TEMPORARY (owner, 30 Nov 2026): two ways to prompt "Find friends" in Home's feed, to compare on the phone.
 *   A: a small person-with-a-plus button beside "Your feed", only while you follow nobody.
 *   B: no prompt in the feed at all (the Find friends button at the top of Home stays either way).
 * Switched in Settings → Try out. Kept on this phone only. Remove this file, the Settings row and the unused version
 * once the owner has chosen.
 */
export type FindFriendsVersion = 'A' | 'B';
const KEY = 'trial-feed-find-friends';
const listeners = new Set<(v: FindFriendsVersion) => void>();

export async function getFindFriendsVersion(): Promise<FindFriendsVersion> {
  const v = await AsyncStorage.getItem(KEY).catch(() => null);
  return v === 'B' ? 'B' : 'A';
}

export async function setFindFriendsVersion(v: FindFriendsVersion): Promise<void> {
  await AsyncStorage.setItem(KEY, v).catch(() => {});
  listeners.forEach((l) => l(v));
}

/** Told when it's switched in Settings, so Home changes straight away. */
export function onFindFriendsVersion(l: (v: FindFriendsVersion) => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
