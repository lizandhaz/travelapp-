import { supabase } from './supabase';
import type { BoardPerson, BoardPostcardKind, BoardRole, Hearts } from './boardPeople';
import { cleanCode } from './boardPeople';
import { fetchFollows } from './friends';
import { fetchMyPeople } from './friendsFeed';
import type { Invitee } from './inviteSearch';
import { friendlyError } from './trips';

/**
 * Shared boards (supabase/migrations/20261212120000_shared_boards.sql): who's on a board, inviting and answering,
 * join codes, hearts and notes. Before that database update has run, the reads quietly return nothing, so boards
 * look exactly as they did.
 */

/** Messages from the database that are already plain English. */
const PLAIN =
  /Only the board.s owner|Want to go can.t be shared|up to 20 people|board is full|You can invite people you follow|isn.t on the app|invite isn.t there|not on that board|not on this board|Too many tries|follow the person who sent you the code|Notes can be up to|can.t change notes|Choose editor|invited a lot of new people/i;

function fail(error: { message?: string }): never {
  const m = error.message ?? '';
  throw new Error(PLAIN.test(m) ? m : friendlyError(error));
}

type PersonRow = { user_id: string; name: string; handle: string | null; avatar_path: string | null; role: BoardRole | null; status: BoardPerson['status']; joined_at: string | null };

/** People you know (you follow them or they follow you), with their faces: matched as you type from the first letter. */
export async function fetchKnownInvitees(): Promise<Invitee[]> {
  const [f, faces] = await Promise.all([fetchFollows(), fetchMyPeople().catch(() => [])]);
  const face = new Map(faces.map((p) => [p.userId, p.avatarPath]));
  const people = new Map<string, Invitee>();
  for (const r of [...f.following, ...f.followers]) {
    const had = people.get(r.userId);
    people.set(r.userId, {
      id: r.userId,
      name: r.name,
      handle: r.handle,
      avatarPath: face.get(r.userId) ?? null,
      iFollow: (had?.iFollow ?? false) || r.relation === 'following',
      followsYou: (had?.followsYou ?? false) || r.relation === 'follower',
    });
  }
  return [...people.values()];
}

/** Anyone on the app whose name or @username matches (2+ letters; adults only for people you don't know). Before the
 * database update that adds it, nothing (people you know are still matched on the phone). */
export async function searchInvitees(query: string): Promise<Invitee[]> {
  const { data, error } = await supabase.rpc('search_people_to_invite', { p_query: query });
  if (error) return [];
  return ((data ?? []) as { id: string; handle: string; name: string; avatar_path: string | null; i_follow: boolean; follows_you: boolean }[]).map((r) => ({
    id: r.id,
    name: r.name,
    handle: r.handle,
    avatarPath: r.avatar_path,
    iFollow: r.i_follow,
    followsYou: r.follows_you,
  }));
}

/** Everyone on a board you're on (owner, members, invites if it's yours, and people who have left). */
export async function fetchBoardPeople(boardId: string): Promise<BoardPerson[]> {
  const { data, error } = await supabase.rpc('board_people', { p_board: boardId });
  if (error) return [];
  return ((data ?? []) as PersonRow[]).map((r) => ({ userId: r.user_id, name: r.name, handle: r.handle, avatarPath: r.avatar_path, role: r.role, status: r.status, joinedAt: r.joined_at }));
}

export async function inviteToBoard(boardId: string, userIds: string[], role: 'editor' | 'viewer'): Promise<number> {
  const { data, error } = await supabase.rpc('invite_to_board', { p_board: boardId, p_users: userIds, p_role: role });
  if (error) fail(error);
  return (data as number) ?? 0;
}

export async function answerBoardInvite(boardId: string, accept: boolean): Promise<void> {
  const { error } = await supabase.rpc('respond_board_invite', { p_board: boardId, p_accept: accept });
  if (error) fail(error);
}

export async function leaveBoard(boardId: string): Promise<void> {
  const { error } = await supabase.rpc('leave_board', { p_board: boardId });
  if (error) fail(error);
}

export async function removeBoardMember(boardId: string, userId: string): Promise<void> {
  const { error } = await supabase.rpc('remove_board_member', { p_board: boardId, p_user: userId });
  if (error) fail(error);
}

export async function setBoardMemberRole(boardId: string, userId: string, role: 'editor' | 'viewer'): Promise<void> {
  const { error } = await supabase.rpc('set_board_member_role', { p_board: boardId, p_user: userId, p_role: role });
  if (error) fail(error);
}

/** Your board's join code: 'get' (made if needed), 'new' (the old one stops working) or 'off'. */
export async function boardInviteCode(boardId: string, action: 'get' | 'new' | 'off' = 'get'): Promise<string | null> {
  const { data, error } = await supabase.rpc('board_invite_code', { p_board: boardId, p_action: action });
  if (error) fail(error);
  return (data as string | null) ?? null;
}

/** Joins the board an invite link is for (the link carries its join code; lib/boardInviteLink.ts). Returns the board's id. */
export async function joinBoardWithCode(code: string): Promise<string> {
  const { data, error } = await supabase.rpc('join_board_with_code', { p_code: cleanCode(code) });
  // The database talks about the code; people only ever see a link.
  if (error) fail({ ...error, message: (error.message ?? '').replace('sent you the code', 'sent you the link') });
  if (!data) throw new Error('This invite link doesn’t work any more. Ask whoever sent it for a new one.');
  return data as string;
}

export type Membership = {
  boardId: string;
  boardName: string;
  role: 'editor' | 'viewer';
  status: 'invited' | 'member';
  ownerId: string;
  ownerName: string;
  ownerHandle: string | null;
  ownerAvatar: string | null;
  /** Members (not counting the owner). */
  members: number;
  createdAt: string;
};

/** Boards other people have shared with you, and invites waiting for an answer. */
export async function fetchMemberships(): Promise<Membership[]> {
  const { data, error } = await supabase.rpc('my_board_memberships');
  if (error) return [];
  return ((data ?? []) as { board_id: string; board_name: string; role: 'editor' | 'viewer'; status: 'invited' | 'member'; owner_id: string; owner_name: string | null; owner_handle: string | null; owner_avatar: string | null; members: number; created_at: string }[]).map((r) => ({
    boardId: r.board_id,
    boardName: r.board_name,
    role: r.role,
    status: r.status,
    ownerId: r.owner_id,
    ownerName: r.owner_name ?? 'Someone',
    ownerHandle: r.owner_handle,
    ownerAvatar: r.owner_avatar,
    members: Number(r.members) || 0,
    createdAt: r.created_at,
  }));
}

/** Hearts on a board's places: how many, and whether one is yours. */
export async function fetchHearts(boardId: string, myId: string): Promise<Hearts> {
  const { data, error } = await supabase.from('board_item_votes').select('item_id, user_id').eq('board_id', boardId);
  if (error) return {};
  const out: Hearts = {};
  for (const r of (data ?? []) as { item_id: string; user_id: string }[]) {
    const h = (out[r.item_id] ??= { count: 0, mine: false });
    h.count += 1;
    if (r.user_id === myId) h.mine = true;
  }
  return out;
}

export async function setHeart(itemId: string, on: boolean, myId: string): Promise<void> {
  const { error } = on
    ? await supabase.from('board_item_votes').insert({ item_id: itemId })
    : await supabase.from('board_item_votes').delete().eq('item_id', itemId).eq('user_id', myId);
  if (error && error.code !== '23505') fail(error);
}

/** Sets (or, with an empty note, clears) the note on something on a board. */
export async function setItemNote(itemId: string, note: string): Promise<void> {
  const { error } = await supabase.rpc('set_board_item_note', { p_item: itemId, p_note: note });
  if (error) fail(error);
}

export type BoardPostcard = {
  kind: BoardPostcardKind;
  actorId: string | null;
  name: string;
  handle: string | null;
  avatarPath: string | null;
  boardId: string | null;
  boardName: string;
  count: number;
  createdAt: string;
};

/** Board invites, joins, "Haz added 3 places…" and deleted boards, newest first ([] before the database update). */
export async function fetchBoardPostcards(): Promise<BoardPostcard[]> {
  const { data, error } = await supabase.rpc('my_board_postcards');
  if (error) return [];
  return ((data ?? []) as { kind: BoardPostcardKind; actor_id: string | null; name: string; handle: string | null; avatar_path: string | null; board_id: string | null; board_name: string; count: number; created_at: string }[]).map((r) => ({
    kind: r.kind,
    actorId: r.actor_id,
    name: r.name,
    handle: r.handle,
    avatarPath: r.avatar_path,
    boardId: r.board_id,
    boardName: r.board_name,
    count: Number(r.count) || 1,
    createdAt: r.created_at,
  }));
}
