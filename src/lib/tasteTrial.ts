import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * TEMPORARY (owner, 1 Dec 2026): three designs for the taste section on profiles, to compare on the phone.
 *   stamps:   postage stamps with a line drawing, overlapping a little and tilted
 *   tags:     luggage tags in terracotta, sand and deep green, tilted like stickers on a suitcase
 *   passport: a "Taste passport" page with round and oval ink stamps
 * Switched in Settings → Try out. Kept on this phone only. Remove this file, the Settings row, the preview screen and
 * the unused designs once the owner has chosen.
 */
export type TasteDesign = 'stamps' | 'tags' | 'passport';
const KEY = 'trial-taste-design';
const listeners = new Set<(v: TasteDesign) => void>();

export async function getTasteDesign(): Promise<TasteDesign> {
  const v = await AsyncStorage.getItem(KEY).catch(() => null);
  return v === 'tags' || v === 'passport' ? v : 'stamps';
}

export async function setTasteDesign(v: TasteDesign): Promise<void> {
  await AsyncStorage.setItem(KEY, v).catch(() => {});
  listeners.forEach((l) => l(v));
}

/** Told when it's switched in Settings, so profiles change straight away. */
export function onTasteDesign(l: (v: TasteDesign) => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
