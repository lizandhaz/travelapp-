/**
 * Shared boards, the parts that are only sums and words (owner, 4 Dec 2026: "invite friends to join a board and edit it
 * with me"). Kept free of the app so tests/boardPeople.test.mjs can check them. The database side is
 * supabase/migrations/20261212120000_shared_boards.sql; the calls are in lib/boardSharing.ts.
 */

export type BoardRole = 'owner' | 'editor' | 'viewer';
export type BoardPerson = {
  userId: string;
  /** "A member" for an under-18 you don't know (rule 3), "Someone" across a block. */
  name: string;
  handle: string | null;
  avatarPath: string | null;
  /** null for someone who has left ('former'). */
  role: BoardRole | null;
  status: 'member' | 'invited' | 'former';
  joinedAt: string | null;
};
export type Hearts = Record<string, { count: number; mine: boolean }>;

/** A name we can't show (rule 3, or a block). */
export const isHiddenName = (name: string) => name === 'A member' || name === 'Someone';
export const firstName = (name: string) => (isHiddenName(name) ? name : name.trim().split(/\s+/)[0] || name);

/** Everyone on the board now (owner and members, not invites or people who've left). */
export const onBoard = (people: BoardPerson[]) => people.filter((p) => p.status === 'member');

/** Is anyone other than the owner on it? */
export const isShared = (people: BoardPerson[]) => onBoard(people).some((p) => p.role !== 'owner');

/** The header's line: "You + Haz" with one other person, "Shared with 3" with more; null when it's only you. */
export function sharedLabel(people: BoardPerson[], myId: string): string | null {
  const others = onBoard(people).filter((p) => p.userId !== myId);
  if (!isShared(people) || !others.length) return null;
  if (others.length === 1 && !isHiddenName(others[0].name)) return `You + ${firstName(others[0].name)}`;
  return `Shared with ${others.length}`;
}

/** The faces in the header: the owner first, then members as they joined; at most `max`, plus how many more. */
export function faceStack(people: BoardPerson[], max = 4): { faces: BoardPerson[]; more: number } {
  const all = onBoard(people).sort((a, b) => (a.role === 'owner' ? -1 : b.role === 'owner' ? 1 : (a.joinedAt ?? '').localeCompare(b.joinedAt ?? '')));
  return all.length > max ? { faces: all.slice(0, max - 1), more: all.length - (max - 1) } : { faces: all, more: 0 };
}

/** "Added by you" / "Added by Haz" on a shared board (nothing when we don't know who). */
export function addedByLine(addedBy: string | null, people: BoardPerson[], myId: string): string | null {
  if (!addedBy) return null;
  if (addedBy === myId) return 'Added by you';
  const p = people.find((x) => x.userId === addedBy);
  return p ? `Added by ${firstName(p.name)}` : null;
}

export const ROLE_LABEL: Record<BoardRole, string> = { owner: 'Owner', editor: 'Can edit', viewer: 'Can view' };
export const canEdit = (role: BoardRole | null | undefined) => role === 'owner' || role === 'editor';

/** Most loved first (hearts), keeping the order they came in for ties. */
export function byLoved<T extends { id: string }>(items: T[], hearts: Hearts): T[] {
  return items
    .map((x, i) => ({ x, i, n: hearts[x.id]?.count ?? 0 }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map((r) => r.x);
}

/** Join codes (inside invite links) are 8 letters and numbers; tidy whatever arrives. */
export const cleanCode = (typed: string) => typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const looksLikeCode = (typed: string) => /^[A-HJ-NP-Z2-9]{8}$/.test(cleanCode(typed));
/** The website's join page (website/join.html), which opens the app at /join/<code>: a link every messaging app can tap. */
export const INVITE_PAGE = 'https://lizandhaz.github.io/travelapp-/join/';
/** The link a board's owner shares (lib/boardInviteLink.ts has the rest). */
export const inviteLink = (code: string) => `${INVITE_PAGE}?c=${encodeURIComponent(cleanCode(code))}`;

/** What the share sheet sends: a link that opens the board (lib/boardInviteLink.ts), or asks newcomers to join first. */
export function inviteMessage(boardName: string, link: string, appName: string, from?: string | null): string {
  return [`${from ? `${firstName(from)} invited you` : 'Join me'} to plan “${boardName}” together on ${appName}.`, `Tap to open it: ${link}`, `New to ${appName}? You’ll join first, then it opens.`].join('\n\n');
}

export type BoardPostcardKind = 'board_invite' | 'board_joined' | 'board_added' | 'board_deleted';
/** "invited you to Trips with Haz", "added 3 places to Trips with Haz". */
export function boardPostcardLine(kind: BoardPostcardKind, board: string, count = 1): string {
  switch (kind) {
    case 'board_invite':
      return `invited you to ${board}`;
    case 'board_joined':
      return `joined ${board}`;
    case 'board_added':
      return count > 1 ? `added ${count} places to ${board}` : `added a place to ${board}`;
    case 'board_deleted':
      return `deleted ${board}`;
  }
}
