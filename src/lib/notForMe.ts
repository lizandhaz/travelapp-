import { getForAccount, removeForAccount, setForAccount } from './accountStore';
import { tasteChanged } from './tasteEvents';

/**
 * Hotels you said aren't for you (owner, 1 Dec 2026: "explicit feedback… said 'not for me'"), from a hotel's own page.
 * They sink to the bottom of their place's stays and hotels very like them drop a little (lib/recommend.ts). Kept on
 * this phone, per account, like "Hotels you love"; tap again to undo.
 */
export type NotForMe = { name: string; slug: string | null };
const KEY = 'not-for-me-hotels';
const MAX = 200;
const same = (a: NotForMe, b: NotForMe) => a.name.trim().toLowerCase() === b.name.trim().toLowerCase() && (a.slug ?? '') === (b.slug ?? '');

export async function getNotForMe(): Promise<NotForMe[]> {
  try {
    const raw = await getForAccount(KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? list.filter((x): x is NotForMe => !!x && typeof (x as NotForMe).name === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

/** Says it isn't for you (or undoes it). Returns whether it's now marked. */
export async function toggleNotForMe(h: NotForMe): Promise<boolean> {
  const list = await getNotForMe();
  const on = list.some((x) => same(x, h));
  const next = on ? list.filter((x) => !same(x, h)) : [h, ...list].slice(0, MAX);
  await setForAccount(KEY, JSON.stringify(next)).catch(() => {});
  tasteChanged();
  return !on;
}

/** Forget them on this phone (when an account is deleted). */
export async function forgetNotForMe(user?: string | null): Promise<void> {
  await removeForAccount(KEY, user).catch(() => {});
}
