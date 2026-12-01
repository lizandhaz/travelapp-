import { countryInfo } from './countryInfo';
import { WORLD_PLACES_RAW } from './worldPlaces';
import { PLACE_ALIASES, PLACE_TOWNS } from './placeAliases';
import { placeDetails } from './placeDetails';
import { sampleCountry } from './placeFeatures';
import { guideAreasFor, staysFor } from './placeStays';
import { places } from './sample';

/**
 * Explore's name search (owner, 1 Dec 2026: "sard" showed Sardinia third, behind two pages that only mentioned
 * sardines). One index of destinations, the towns and areas they cover, hotels and restaurants, ranked by how well
 * the name matches, most important first:
 *   1. exact ("Sardinia")                       100
 *   2. the name starts with it ("sard")           80
 *   3. a word in the name starts with it ("vegas") 60
 *   4. a destination's country or region ("italy", "cote d'azur")   50
 *   5. the text is inside the name                 40
 *   6. a close spelling ("sardnia", "santorni")    30
 * Within a step, destinations come before towns, then hotels and restaurants, then the better-known and the ones that
 * suit you (each worth a few points, never a whole step). Another name (lib/placeAliases.ts: "Sardegna", "NYC") counts
 * as the name, a few points lower. Capitals, accents, apostrophes and punctuation are ignored. Pure;
 * tests/placeSearch.test.mjs.
 */

export type NameHitKind = 'place' | 'town' | 'hotel' | 'restaurant';
export type NameHit = {
  kind: NameHitKind;
  name: string;
  /** "Island, Italy", "City, Sardinia", "Hotel, Sardinia". */
  sub: string;
  /** The place page it opens (a hotel opens its own page there). */
  slug: string;
  score: number;
  /** Which name it matched, when it wasn't the main one ("Sardegna"). */
  via?: string;
  /** The kind of match: 100 exact … 30 close spelling (see above). */
  step: number;
};

/** Lower case, no accents, "&" as "and", apostrophes dropped, other punctuation as spaces. */
export function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** What kind of place each page is, for the line under its name ("Island, Italy"). */
const KIND: Record<string, string> = {
  bath: 'City', borabora: 'Island', brighton: 'Seaside town', cambridge: 'City', cheltenham: 'Spa town', como: 'Lake',
  copenhagen: 'City', cotswolds: 'Countryside', crete: 'Island', deia: 'Village', heidelberg: 'City', hydra: 'Island',
  kyoto: 'City', lisbon: 'City', longleat: 'Safari park', madeira: 'Island', maldives: 'Islands', marrakech: 'City',
  mauritius: 'Island', orlando: 'City', oxford: 'City', paris: 'City', positano: 'Town', puglia: 'Town', seychelles: 'Island',
  sicily: 'City', stanton: 'Ski resort', stives: 'Seaside town', stratford: 'Town', turks: 'Islands', verbier: 'Ski resort',
  warwick: 'Castle', york: 'City', zanzibar: 'Island', zermatt: 'Ski resort', comporta: 'Beach village', chamonix: 'Ski resort',
  courchevel: 'Ski resort', valthorens: 'Ski resort', southafrica: 'Country', corfu: 'Island', cyprus: 'Island', mallorca: 'Island',
  tenerife: 'Island', costabrava: 'Coast', algarve: 'Region', venice: 'City', tuscany: 'Region', capri: 'Island', milan: 'City',
  zurich: 'City', valdisere: 'Ski resort', avoriaz: 'Ski resort', kitzbuhel: 'Ski resort', dubai: 'City', victoriafalls: 'Waterfall',
  tanzania: 'Country', singapore: 'City', srilanka: 'Country', newyork: 'City', lasvegas: 'City', sanfrancisco: 'City',
  lakelouise: 'Lake', whitsundays: 'Islands', hamiltonisland: 'Island', rottnest: 'Island', santorini: 'Island', mykonos: 'Island',
  rhodes: 'Island', zakynthos: 'Island', athens: 'City', barcelona: 'City', seville: 'City', marbella: 'Town', menorca: 'Island',
  porto: 'City', lanzarote: 'Island', madrid: 'City', rome: 'City', grancanaria: 'Island', ibiza: 'Island', sardinia: 'Island',
  garda: 'Lake', cinqueterre: 'Coast', florence: 'City', nice: 'City', provence: 'Region', monaco: 'City', bordeaux: 'City',
  malta: 'Island', croatia: 'Country',
};

type Entry = {
  kind: NameHitKind;
  name: string;
  sub: string;
  slug: string;
  /** The main name and its other names, ready to compare. */
  names: { text: string; words: string[]; alias?: string }[];
  /** Country and region words (destinations only): "italy", "cote d azur". */
  where: string[];
  /** 0–4: how well known. */
  pop: number;
  /** Close spellings are only tried for these (destinations, towns, restaurants, hand-picked hotels). */
  fuzzy: boolean;
};

const named = (text: string, alias?: string) => ({ text: norm(text), words: norm(text).split(' ').filter(Boolean), alias });
/** "Hotel Cala di Volpe" can be typed as "cala di volpe". */
const bare = (name: string) => name.replace(/^(the|hotel|grand hotel|hôtel|albergo)\s+/i, '');

let INDEX: Entry[] | null = null;
function buildIndex(): Entry[] {
  const out: Entry[] = [];
  const big = new Set(WORLD_PLACES_RAW.split(';').map((r) => norm(r.split('|')[0])));
  const known = new Set<string>();
  for (const p of places) {
    const country = sampleCountry(p.slug) || countryInfo(p.region.split(',').pop()?.trim() ?? '').name;
    const kind = KIND[p.slug] ?? 'Destination';
    const aliases = PLACE_ALIASES[p.slug] ?? [];
    const regionParts = p.region.split(/,|&/).map((x) => x.trim()).filter(Boolean);
    out.push({
      kind: 'place',
      name: p.name,
      sub: kind === 'Country' || norm(country) === norm(p.name) ? kind : `${kind}, ${country}`,
      slug: p.slug,
      names: [named(p.name), ...(bare(p.name.replace(/^The /, '')) !== p.name ? [named(p.name.replace(/^The /, ''))] : []), ...aliases.map((a) => named(a, a))],
      where: [...new Set([norm(country), ...regionParts.map(norm)])].filter((w) => w && w !== norm(p.name)),
      pop: Math.max(0, Math.min(4, ((p.score ?? 8) - 7.8) * 2.5)),
      fuzzy: true,
    });
    known.add(norm(p.name));
    for (const a of aliases) known.add(norm(a));
  }
  // Towns and areas a page covers (from the stay guide): "Cagliari · City, Sardinia" opens Sardinia.
  for (const page of places) {
    const guide = guideAreasFor(page.slug).flatMap(([area, , towns]) => [area, ...towns.split('|')]);
    for (const town of [...(PLACE_TOWNS[page.slug] ?? []), ...guide]) {
      {
        const key = norm(town);
        if (!key || known.has(key)) continue;
        known.add(key);
        out.push({ kind: 'town', name: town, sub: `${big.has(key) ? 'City' : 'Area'}, ${page.name}`, slug: page.slug, names: [named(town)], where: [], pop: 1, fuzzy: true });
      }
    }
  }
  // Hotels and villas: hand-picked first, then the guide's and OpenStreetMap's.
  for (const p of places) {
    const seen = new Set<string>();
    for (const raw of staysFor(p.slug)) {
      // Some OpenStreetMap names end in stray punctuation ("7Pines Resort Sardinia,").
      const s = { ...raw, name: raw.name.replace(/[\s,;:–-]+$/, '') };
      const key = norm(s.name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const picked = !s.source || s.source === 'page' || s.source === 'catalog';
      out.push({
        kind: 'hotel',
        name: s.name,
        sub: `${s.type && s.type !== 'Other' ? s.type : 'Place to stay'}, ${p.name}`,
        slug: p.slug,
        names: [named(s.name), ...(bare(s.name) !== s.name ? [named(bare(s.name))] : [])],
        where: [],
        pop: picked ? 2 : s.source === 'guide' ? 1 : 0,
        fuzzy: picked,
      });
    }
    for (const e of placeDetails[p.slug]?.eats ?? []) {
      const head = e.name.split(',')[0].trim();
      out.push({ kind: 'restaurant', name: e.name, sub: `Restaurant, ${p.name}`, slug: p.slug, names: [named(e.name), ...(head !== e.name ? [named(head)] : [])], where: [], pop: 2, fuzzy: true });
    }
  }
  return out;
}
const index = () => (INDEX ??= buildIndex());

/** Edits to turn one word into another (insert, delete, change, swap two letters), giving up past `max`. */
export function editDistance(a: string, b: string, max = 3): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v);
      best = Math.min(best, v);
    }
    if (best > max) return max + 1;
    prev2.splice(0, prev2.length, ...prev);
    prev = cur;
  }
  return prev[b.length];
}

/** How many slips a word this long may have: none under 4 letters, one up to 6, two from 7. */
const slips = (n: number) => (n < 4 ? 0 : n < 7 ? 1 : 2);

/** The step a name reaches for the typed text (0 = no match). */
function nameStep(q: string, qWords: string[], n: { text: string; words: string[] }, fuzzy: boolean): number {
  if (n.text === q) return 100;
  if (n.text.startsWith(q)) return 80;
  // Every typed word starts a word of the name, in any order ("como", "lake co", "vegas").
  if (qWords.every((w) => n.words.some((x) => x.startsWith(w)))) return 60;
  if (q.length >= 3 && n.text.includes(q)) return 40;
  if (fuzzy && q.length >= 4) {
    const allow = slips(q.replace(/ /g, '').length);
    const whole = n.text.replace(/ /g, '');
    const typed = q.replace(/ /g, '');
    // The whole name, or as much of it as has been typed ("sardn" vs "sardi"), or one of its words.
    const d = Math.min(editDistance(typed, whole, allow), editDistance(typed, whole.slice(0, typed.length), allow), ...n.words.filter((w) => w.length >= 4).map((w) => editDistance(typed, w, allow)));
    if (d <= allow) return 30 - d * 4;
  }
  return 0;
}

const TYPE_BONUS: Record<NameHitKind, number> = { place: 8, town: 5, hotel: 0, restaurant: 0 };

/**
 * Names matching what's been typed, best first. `boost(slug)` (0–1) lifts destinations that suit you or that you or
 * your friends have saved by up to 3 points, never past a better kind of match. One or two letters only look at
 * destinations and towns; hotels and restaurants join from three.
 */
export function searchNames(text: string, { boost, limit = 30 }: { boost?: (slug: string) => number; limit?: number } = {}): NameHit[] {
  const q = norm(text);
  if (!q) return [];
  const qWords = q.split(' ');
  const out: NameHit[] = [];
  for (const e of index()) {
    if (q.length < 3 && (e.kind === 'hotel' || e.kind === 'restaurant')) continue;
    let step = 0;
    let via: string | undefined;
    for (const n of e.names) {
      const s = nameStep(q, qWords, n, e.fuzzy) - (n.alias ? 3 : 0);
      if (s > step) {
        step = s;
        via = n.alias;
      }
    }
    if (e.kind === 'place' && step < 50 && q.length >= 3) {
      // "italy", "cote d'azur": the places in it.
      if (e.where.some((w) => w === q || (w.startsWith(q) && q.length >= 4) || (qWords.length > 1 && qWords.every((x) => w.split(' ').some((y) => y.startsWith(x)))))) step = 50;
    }
    if (!step) continue;
    const score = step + TYPE_BONUS[e.kind] + e.pop + (e.kind === 'place' && boost ? 3 * Math.max(0, Math.min(1, boost(e.slug))) : 0);
    out.push({ kind: e.kind, name: e.name, sub: e.sub, slug: e.slug, score, step, ...(via ? { via } : {}) });
  }
  out.sort((a, b) => b.score - a.score || a.name.length - b.name.length || a.name.localeCompare(b.name));
  // Close spellings only help when nothing really matches: with a name that starts with what was typed, they're noise
  // ("sard" shouldn't bring up Lake Garda).
  const real = out.some((h) => h.step >= 50);
  return (real ? out.filter((h) => h.step >= 40) : out).slice(0, limit);
}

/** "Did you mean…": the closest destinations, more forgiving than search, for when nothing matched. */
export function suggestNames(text: string, count = 3): NameHit[] {
  const q = norm(text).replace(/ /g, '');
  if (q.length < 3) return [];
  return index()
    .filter((e) => e.kind === 'place')
    .map((e) => {
      const d = Math.min(...e.names.map((n) => Math.min(editDistance(q, n.text.replace(/ /g, ''), 4), editDistance(q, n.text.replace(/ /g, '').slice(0, q.length), 4))));
      return { kind: e.kind, name: e.name, sub: e.sub, slug: e.slug, score: 10 - d + e.pop / 4, step: 0, d };
    })
    .filter((x) => x.d <= Math.max(2, Math.floor(q.length / 3)))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ d: _d, ...hit }) => hit);
}
