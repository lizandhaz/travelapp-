import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { cleanCode, looksLikeCode } from './boardPeople';

/**
 * Board invite links (owner, 4 Dec 2026: "opening a shared invite link should take you straight to the board, or to
 * sign-up first if you're new"; the "Join a board with a code" screen was removed at the same time).
 *
 * Behind the scenes a link still carries the board's join code (board_invites, join_board_with_code: wrong tries are
 * limited and rule 3 is checked in the database), but nobody types it any more:
 *   https://lizandhaz.github.io/travelapp-/join/?c=K7QFM2PX   (the website's join page, website/join.html, a link
 *        every messaging app can tap; boardPeople.ts inviteLink) → opens the app at /join/K7QFM2PX (app/join/[code].tsx) → the board.
 * Signed out, the app keeps the code here while you join or log in, then opens the board (usePendingBoardInvite).
 */

const PENDING = 'pendingBoardInvite';
const KEEP_FOR = 24 * 60 * 60 * 1000;
/** When a kept invite was last opened, so first-time setup doesn't jump in front of the board. */
let handledAt = 0;

/** Signed out: keep the invite until you've joined or logged in. */
export async function savePendingInvite(code: string): Promise<void> {
  handledAt = Date.now();
  try {
    await AsyncStorage.setItem(PENDING, JSON.stringify({ code: cleanCode(code), at: Date.now() }));
  } catch {
    // Nowhere to keep it: the link can simply be tapped again after joining.
  }
}

async function takePendingInvite(): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem(PENDING);
    if (!raw) return null;
    await AsyncStorage.removeItem(PENDING);
    const { code, at } = JSON.parse(raw) as { code: string; at: number };
    return looksLikeCode(code) && Date.now() - at < KEEP_FOR ? cleanCode(code) : null;
  } catch {
    return null;
  }
}

/** Is an invite on its way (kept, or opened in the last minute)? Home waits with first-time setup until it's done. */
export async function invitePending(): Promise<boolean> {
  if (Date.now() - handledAt < 60_000) return true;
  try {
    return !!(await AsyncStorage.getItem(PENDING));
  } catch {
    return false;
  }
}

/** Once someone is signed in, opens an invite they tapped while signed out (in the root layout). */
export function usePendingBoardInvite(userId: string | null) {
  useEffect(() => {
    if (!userId) return;
    let live = true;
    takePendingInvite().then((code) => {
      if (!live || !code) return;
      handledAt = Date.now();
      router.push(`/join/${code}`);
    });
    return () => {
      live = false;
    };
  }, [userId]);
}
