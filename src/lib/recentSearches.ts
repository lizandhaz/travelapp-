import { getForAccount, removeForAccount, setForAccount } from './accountStore';

/**
 * Recent searches on Explore (owner, 1 Dec 2026: shown when the search box is empty), kept on the phone per account:
 * the newest first, eight at most, the same search once.
 */
const KEY = 'recentSearches';
const MAX = 8;

export async function loadRecentSearches(): Promise<string[]> {
  try {
    const raw = await getForAccount(KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export async function rememberSearch(text: string, current: string[]): Promise<string[]> {
  const t = text.trim().replace(/\s+/g, ' ');
  if (t.length < 2) return current;
  const next = [t, ...current.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, MAX);
  await setForAccount(KEY, JSON.stringify(next)).catch(() => {});
  return next;
}

export async function clearRecentSearches(): Promise<void> {
  await removeForAccount(KEY).catch(() => {});
}
