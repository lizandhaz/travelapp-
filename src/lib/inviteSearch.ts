/**
 * Finding people to invite to a board as you type (owner, 4 Dec 2026). Pure, so it's tested (tests/inviteSearch.test.mjs).
 *
 * People you know (lib/friends.ts) are matched here from the first letter, straight away; anyone else on the app comes
 * from the database from two letters (search_people_to_invite, which also keeps rule 3: under-18s are never found by
 * people who don't know them). Both lists are merged and ranked: people you both follow, then people you follow, then
 * people who follow you, then everyone else; within each, the best match first.
 */

export type Invitee = { id: string; name: string; handle: string; avatarPath: string | null; iFollow: boolean; followsYou: boolean };

/** Lower case, accents and a leading "@" gone: "@Zoë " → "zoe". */
export function plainQuery(text: string): string {
  return text
    .replace(/^\s*@/, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Letters to type before anyone you don't know is looked up. */
export const MIN_REMOTE = 2;

/** One letter off (a slip, a missing or an extra letter). */
function oneOff(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const rest = (x: string, n: number) => x.slice(i + n);
  return rest(a, 1) === rest(b, 1) || rest(a, 1) === rest(b, 0) || rest(a, 0) === rest(b, 1);
}

/** How well someone matches what's typed: 0 = not at all, higher = better. */
export function matchScore(p: Pick<Invitee, 'name' | 'handle'>, typed: string): number {
  const q = plainQuery(typed);
  if (!q) return 0;
  const name = plainQuery(p.name);
  const handle = p.handle.toLowerCase();
  const words = name.split(' ');
  if (handle === q) return 100;
  if (name === q) return 95;
  if (name.startsWith(q)) return 90;
  if (words.some((w) => w.startsWith(q))) return 80;
  if (handle.startsWith(q)) return 70;
  if (q.length < 2) return 0;
  if (name.includes(q)) return 50;
  if (handle.includes(q)) return 40;
  // A small slip ("hraz" for Haz, "harriot"), from four letters.
  if (q.length >= 4 && !q.includes(' ') && [...words, handle].some((w) => oneOff(w.slice(0, q.length), q) || oneOff(w, q))) return 30;
  return 0;
}

/** 3 = you follow each other, 2 = you follow them, 1 = they follow you, 0 = not yet. */
export const closeness = (p: Pick<Invitee, 'iFollow' | 'followsYou'>) => (p.iFollow && p.followsYou ? 3 : p.iFollow ? 2 : p.followsYou ? 1 : 0);

/** The same people from two lists, once each (what either list knows about them kept). */
export function mergePeople(...lists: Invitee[][]): Invitee[] {
  const byId = new Map<string, Invitee>();
  for (const p of lists.flat()) {
    const had = byId.get(p.id);
    byId.set(
      p.id,
      had ? { ...had, avatarPath: had.avatarPath ?? p.avatarPath, iFollow: had.iFollow || p.iFollow, followsYou: had.followsYou || p.followsYou } : p,
    );
  }
  return [...byId.values()];
}

/**
 * Suggestions for what's typed: `known` = people you know (matched here), `found` = what the database found for this
 * text (it has already matched them, so they're kept even when the spelling rules here differ). Never `me`.
 */
export function rankInvitees(typed: string, known: Invitee[], found: Invitee[] = [], me: string | null = null, limit = 8): Invitee[] {
  const q = plainQuery(typed);
  if (!q) return [];
  const fromDb = new Set(found.map((p) => p.id));
  return mergePeople(known, found)
    .filter((p) => p.id !== me)
    .map((p) => ({ p, score: Math.max(matchScore(p, q), fromDb.has(p.id) ? 10 : 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => closeness(b.p) - closeness(a.p) || b.score - a.score || a.p.name.localeCompare(b.p.name))
    .slice(0, limit)
    .map((x) => x.p);
}

/** Can this person be added? Not you, not twice, and not past the board's limit. */
export function canAdd(picked: Pick<Invitee, 'id'>[], id: string, me: string | null, max: number): boolean {
  return id !== me && !picked.some((p) => p.id === id) && picked.length < max;
}

/** "Haz will get an invite…" / "Haz and Tom…" / "Haz and 4 others…". */
export function invitedLine(names: string[]): string {
  const first = (n: string) => n.trim().split(/\s+/)[0] || n;
  if (!names.length) return '';
  const who = names.length === 1 ? first(names[0]) : names.length === 2 ? `${first(names[0])} and ${first(names[1])}` : `${first(names[0])} and ${names.length - 1} others`;
  return `${who} will get an invite to add to this board with you.`;
}
