import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEV_TOOLS } from './devFlags';
import { supabase } from './supabase';

/**
 * The developer account switcher's sign-ins (owner, 4 Dec 2026). Only ever loaded when DEV_TOOLS is on (lib/devFlags.ts).
 *
 * The three test accounts are made by supabase/migrations/20261213120000_test_accounts.sql. They sign in with one shared
 * password, EXPO_PUBLIC_TEST_ACCOUNTS_KEY, which exists only in the Expo project's "preview" environment (the repo is
 * public, so it is never written here). Switching from your own account keeps your own sign-in on the phone, so "Back to
 * my account" needs no code either.
 */

export type TestAccount = { email: string; name: string; handle: string };

export const TEST_ACCOUNTS: TestAccount[] = [
  { email: 'test-liz@example.com', name: 'Test Liz', handle: 'test_liz' },
  { email: 'test-haz@example.com', name: 'Test Haz', handle: 'test_haz' },
  { email: 'test-susan@example.com', name: 'Test Susan', handle: 'test_susan' },
];

const TEST_KEY = process.env.EXPO_PUBLIC_TEST_ACCOUNTS_KEY ?? '';
const HOME = 'dev.homeSession';

export const isTestEmail = (email: string | null | undefined) => !!email && TEST_ACCOUNTS.some((a) => a.email === email.toLowerCase());

type Home = { email: string; access_token: string; refresh_token: string };

async function readHome(): Promise<Home | null> {
  try {
    const raw = await AsyncStorage.getItem(HOME);
    return raw ? (JSON.parse(raw) as Home) : null;
  } catch {
    return null;
  }
}

/** Your own account, kept while you're using a test one (its email, for "Back to …"). */
export async function homeAccountEmail(): Promise<string | null> {
  return (await readHome())?.email ?? null;
}

/** Signs in as a test account straight away. */
export async function switchToTestAccount(email: string): Promise<void> {
  if (!DEV_TOOLS) throw new Error('Test accounts are only in the preview app.');
  if (!TEST_KEY) throw new Error('This copy of the app was published without the test accounts’ key.');
  const { data } = await supabase.auth.getSession();
  const now = data.session;
  if (now?.user.email === email) return;
  // Keep your own sign-in (never a test account's), so you can come back without a code. Not signing out: that would
  // end your own session on the server.
  if (now && !isTestEmail(now.user.email)) {
    await AsyncStorage.setItem(HOME, JSON.stringify({ email: now.user.email ?? '', access_token: now.access_token, refresh_token: now.refresh_token } satisfies Home));
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password: TEST_KEY });
  if (error) {
    throw new Error(
      /invalid login credentials/i.test(error.message)
        ? 'That test account isn’t there yet. The database update that adds them may not have run.'
        : `Couldn’t switch: ${error.message}`,
    );
  }
}

/** Back to your own account, with the sign-in kept when you switched away. */
export async function backToMyAccount(): Promise<void> {
  const home = await readHome();
  if (!home) throw new Error('Your own account isn’t saved on this phone. Sign out and log in with your email.');
  const { error } = await supabase.auth.setSession({ access_token: home.access_token, refresh_token: home.refresh_token });
  if (error) {
    await AsyncStorage.removeItem(HOME);
    throw new Error('Your own sign-in has run out. Sign out and log in with your email code.');
  }
  await AsyncStorage.removeItem(HOME);
}
