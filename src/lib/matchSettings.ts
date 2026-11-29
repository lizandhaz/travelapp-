import { currentAccount, getForAccount, removeForAccount, setForAccount } from './accountStore';
import { tasteChanged } from './tasteEvents';

/**
 * What your scores are allowed to use, switched in Settings → Your scores. Stored on the phone, for each account.
 * Everything is on unless you turn it off. (The places you look at have their own switch in views.ts,
 * because turning that off also stops them being recorded.)
 */
export type MatchSettings = {
  /** Your own trips and how you rated them. */
  trips: boolean;
  /** Your Want to go list and your other lists. */
  saves: boolean;
  /** Your friends' ratings (and what they recommend). */
  friends: boolean;
};

const KEY = 'match-settings';
export const DEFAULT_MATCH_SETTINGS: MatchSettings = { trips: true, saves: true, friends: true };
// Remembered for the account it was read for, so signing in as someone else reads theirs.
let cached: { user: string | null; settings: MatchSettings } | null = null;

/** Forget these settings on this phone (when an account is deleted). */
export async function forgetMatchSettings(user?: string | null) {
  cached = null;
  await removeForAccount(KEY, user).catch(() => {});
}

export async function getMatchSettings(): Promise<MatchSettings> {
  const user = await currentAccount();
  if (cached && cached.user === user) return cached.settings;
  let settings: MatchSettings;
  try {
    const raw = await getForAccount(KEY, user);
    settings = { ...DEFAULT_MATCH_SETTINGS, ...(raw ? (JSON.parse(raw) as Partial<MatchSettings>) : {}) };
  } catch {
    settings = { ...DEFAULT_MATCH_SETTINGS };
  }
  cached = { user, settings };
  return settings;
}

export async function setMatchSetting(key: keyof MatchSettings, on: boolean): Promise<MatchSettings> {
  const user = await currentAccount();
  const next = { ...(await getMatchSettings()), [key]: on };
  cached = { user, settings: next };
  await setForAccount(KEY, JSON.stringify(next), user).catch(() => {});
  tasteChanged();
  return next;
}
