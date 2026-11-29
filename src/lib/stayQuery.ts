/**
 * Forgiving hotel search (owner, Nov 2026: "I love Ecos on Crete, but I couldn't find it"): partial names ("ikos kis"),
 * spelling slips ("elounda beech") and sound-alikes ("ecos" → Ikos), and words for the place too ("ikos crete").
 * Pure functions (tests/stayQuery.test.mjs).
 */

/** Lower case, no accents or punctuation, single spaces. */
export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** How a word sounds, roughly, so "ecos" and "ikos", "filoxenia" and "philoxenia" meet. */
export function soundKey(w: string): string {
  return w
    .replace(/ph/g, 'f')
    .replace(/ck|c|q/g, 'k')
    .replace(/[ey]/g, 'i')
    .replace(/z/g, 's')
    .replace(/w/g, 'v')
    .replace(/h/g, '')
    .replace(/(.)\1+/g, '$1');
}

/** Edit distance with swaps (Damerau–Levenshtein, optimal string alignment), stopping early past `max`. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

/** A word with how it sounds, worked out once. */
type Word = { w: string; sound: string };
const word = (w: string): Word => ({ w, sound: soundKey(w) });

/** How well one typed word matches one word of a name: 0 exact … 4 starts like it sounds, or null. */
function wordMatch({ w: q, sound: qs }: Word, { w, sound: ws }: Word, last: boolean): number | null {
  if (w === q) return 0;
  // The word you're still typing can be the start of a word ("kis" → Kissamos).
  if (w.startsWith(q) && (last || q.length >= 3)) return 1;
  // The whole word, spelt as it sounds ("ecos" → Ikos): as good as a slip of one letter.
  if (q.length >= 3 && qs === ws) return 1.5;
  if (q.length >= 4 && w.startsWith(q.slice(0, -1)) && editDistance(q, w.slice(0, q.length), 1) <= 1) return 2;
  const allowed = q.length >= 8 ? 2 : q.length >= 4 ? 1 : 0;
  if (allowed && editDistance(q, w, allowed) <= allowed) return 3;
  if (q.length >= 4 && w.length > q.length && ws.startsWith(qs)) return 4;
  return null;
}

/** Words that don't help tell hotels apart. */
const FILLER = new Set(['the', 'hotel', 'hotels', 'resort', 'and', 'a', 'in', 'at', 'spa', 'by']);

export type StayMatchTarget = { name: string; /** Its town, area, place and country, to match "ikos crete". */ where: string };

/** A stay's words tidied once, so searching thousands of hotels doesn't redo it for every letter typed. */
export type PreparedStay = { name: string; nameWords: Word[]; whereWords: Word[] };
export function prepareStay(target: StayMatchTarget): PreparedStay {
  const name = fold(target.name);
  return { name, nameWords: name.split(' ').map(word), whereWords: fold(target.where).split(' ').filter(Boolean).map(word) };
}

/** What's typed, tidied once per search. */
export type PreparedQuery = { whole: string; words: Word[] };
export function prepareQuery(query: string): PreparedQuery | null {
  const whole = fold(query);
  const words = whole.split(' ').filter(Boolean);
  return words.length ? { whole, words: words.map(word) } : null;
}

/** The best match of a typed word among some words (99 for none). */
function best(q: Word, words: Word[], last: boolean): number {
  let min = 99;
  for (const w of words) {
    const m = wordMatch(q, w, last);
    if (m != null && m < min) min = m;
  }
  return min;
}

/** stayMatchRank for a query and stay that have already been tidied (lib/placeStays searchHotels). */
export function rankPrepared(query: PreparedQuery, target: PreparedStay): number | null {
  const { whole, words } = query;
  const { name, nameWords, whereWords } = target;
  // The whole name typed from the start is the best match there is.
  if (name.startsWith(whole)) return whole.length >= name.length ? 0 : 1;
  let total = 0;
  let onName = 0;
  for (let i = 0; i < words.length; i++) {
    const q = words[i];
    const last = i === words.length - 1;
    const inName = best(q, nameWords, last);
    const inWhere = best(q, whereWords, last);
    if (inName >= 99 && inWhere >= 99) {
      if (FILLER.has(q.w)) continue;
      return null;
    }
    if (inName <= inWhere) {
      total += inName;
      if (!FILLER.has(q.w)) onName++;
    } else total += inWhere + 0.5;
  }
  if (!onName) return null;
  return 2 + total;
}

/**
 * How well a stay matches what's typed (lower is better), or null for no match. Every typed word must match a word of
 * the name or of where it is, and at least one must match the name.
 */
export function stayMatchRank(query: string, target: StayMatchTarget): number | null {
  const q = prepareQuery(query);
  return q ? rankPrepared(q, prepareStay(target)) : null;
}
