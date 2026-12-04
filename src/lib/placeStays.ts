import { hotelInfo, type HotelStyle } from './hotels';
import { plain } from './knownPlaces';
import { placeDetails, type PlaceDetail } from './placeDetails';
import { getPlace, places } from './sample';
import { OSM_HOTELS } from './osmHotels';
import { GUIDE_AREAS, STAY_CATALOG } from './stayCatalog';
import { STAY_GUIDE } from './stayGuide';
import { fold, prepareQuery, prepareStay, rankPrepared, type PreparedStay } from './stayQuery';

/**
 * Every place to stay we know for a place page (owner, Nov 2026: "not enough hotels"): the page's own picks
 * (placeDetails, with friends and prices), then the hand-picked catalogue (stayCatalog.ts: real hotels with a rough
 * price, area and styles), then the well-known stays in its area from the stay guide (stayGuide.ts: no price yet, so
 * they read "Price to check" and only show with the price slider at "Any price").
 */
export type PlaceStay = PlaceDetail['stays'][number] & {
  /** The town or area it's in ("Elounda"). */
  area?: string | null;
  styles?: HotelStyle[];
  /** Class 1–5, when we know it. */
  tier?: number | null;
  /** page: the place page's own; catalog: hand-picked with a price; guide: the stay guide; osm: OpenStreetMap. */
  source: 'page' | 'catalog' | 'guide' | 'osm';
  /** Stars from OpenStreetMap (1–5), when it has them. */
  stars?: number | null;
};

const GUIDE_KINDS: Record<string, string> = { '^': 'Villa', '+': 'B&B', '~': 'Other', '*': 'Other' };
const guideName = (raw: string) => (GUIDE_KINDS[raw[0]] ? raw.slice(1) : raw);

/** The stay guide's areas for a place: the same name, a town in it, or a hand-made alias. */
/** The stay guide's areas a place page covers (its towns and areas, for search too). */
export function guideAreasFor(slug: string) {
  const place = getPlace(slug);
  if (!place) return [];
  const names = [place.name, place.name.replace(/^The /, ''), ...(GUIDE_AREAS[slug] ?? [])].map(plain);
  return STAY_GUIDE.filter(([area, , near]) => names.includes(plain(area)) || near.split('|').some((n) => names.includes(plain(n))));
}

const cache = new Map<string, PlaceStay[]>();

export function staysFor(slug: string): PlaceStay[] {
  const hit = cache.get(slug);
  if (hit) return hit;
  const place = getPlace(slug);
  const seen = new Set<string>();
  const out: PlaceStay[] = [];
  const add = (s: PlaceStay) => {
    const k = plain(s.name);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(s);
  };
  for (const s of placeDetails[slug]?.stays ?? []) add({ ...s, source: 'page' });
  for (const [name, type, price, area, styles, tier] of STAY_CATALOG[slug] ?? []) {
    add({ name, type, match: null, featured: false, sub: `from £${price} a night · ${area}`, because: null, score: null, photo: null, area, styles: styles.split('|') as HotelStyle[], tier: tier ?? null, source: 'catalog' });
  }
  for (const [area, , , list] of guideAreasFor(slug)) {
    for (const raw of list.split('|')) {
      const where = place && plain(area) !== plain(place.name) ? area : null;
      add({ name: guideName(raw), type: GUIDE_KINDS[raw[0]] ?? 'Hotel', match: null, featured: false, sub: where ? `Price to check · ${where}` : 'Price to check', because: null, score: null, photo: null, area: where, source: 'guide' });
    }
  }
  // Every other named hotel around the place, from OpenStreetMap (lib/osmHotels.ts, © OpenStreetMap contributors, ODbL),
  // leaving out ones we already have under a slightly different name ("Blue Palace, a Luxury Collection Resort").
  const local = new Set(fold(`${place?.name ?? ''} ${place?.region ?? ''}`).split(' '));
  const known = out.map((s) => tellingWords(s.name, local));
  for (const [name, kind, stars, area] of osmRows(slug)) {
    const words = tellingWords(name, local);
    if (known.some((k) => sameHotel(k, words))) continue;
    known.push(words);
    const n = stars ? Number(stars) : null;
    add({
      name,
      type: kind === 'g' ? 'B&B' : 'Hotel',
      match: null,
      featured: false,
      sub: [n ? '★'.repeat(n) : null, 'Price to check', area || null].filter(Boolean).join(' · '),
      because: null,
      score: null,
      photo: null,
      area: area || null,
      styles: kind === 'r' ? ['resort'] : kind === 'g' ? ['boutique'] : undefined,
      // Stars as a rough class: 5★ luxury, 4★ upscale, 3★ comfortable or less.
      tier: n == null ? null : n >= 5 ? 4 : n === 4 ? 3 : 2,
      stars: n,
      source: 'osm',
    });
  }
  cache.set(slug, out);
  return out;
}

/** Words that don't tell hotels apart. */
const STEM_SKIP = new Set(['the', 'hotel', 'hotels', 'resort', 'resorts', 'spa', 'and', 'of', 'a', 'by', 'suites', 'suite', 'boutique', 'luxury', 'collection', 'apartments', 'villas', 'hotel', 'le', 'la', 'il', 'el', 'beach', 'club']);

/**
 * The words that tell a hotel apart: not "hotel", "resort" and the like, nor the place it's in
 * ("Four Seasons Resort Bora Bora" → four, seasons). A name made only of such words keeps them all.
 */
export function tellingWords(name: string, local: Set<string> = new Set()): string[] {
  const all = fold(name).split(' ').filter(Boolean);
  const words = all.filter((w) => !STEM_SKIP.has(w) && !local.has(w));
  return [...new Set(words.length ? words : all)];
}

/**
 * The same hotel under two spellings: the same telling words, or one name's (two or more) all inside the other's
 * ("Iberostar Creta Marine" / "Iberostar Selection Creta Marine"). One shared word isn't enough: "Hilton" isn't
 * "DoubleTree by Hilton".
 */
export function sameHotel(a: string[], b: string[]): boolean {
  const [small, big] = a.length <= b.length ? [a, b] : [b, a];
  if (!small.length || !small.every((w) => big.includes(w))) return false;
  return small.length === big.length || small.length >= 2;
}

/** A place's OpenStreetMap hotels as [name, kind, stars, area]. */
function osmRows(slug: string): [string, string, string, string][] {
  const raw = OSM_HOTELS[slug];
  if (!raw) return [];
  return raw.split(';').map((r) => {
    const [name = '', kind = 'h', stars = '', area = ''] = r.split('|');
    return [tidyName(name).replace(/ Reception$/, ''), kind, stars, area] as [string, string, string, string];
  }).filter(([name]) => name.length >= 4); // "m3", "BB": too short to be a name anyone would know
}

/** "MIMARU SUITES KYOTO SHIJO" → "Mimaru Suites Kyoto Shijo": names typed in capitals read as shouting in a list. */
function tidyName(name: string): string {
  if (name.length <= 6 || name !== name.toUpperCase() || !/[A-Z]/.test(name)) return name;
  return name.toLowerCase().replace(/(^|[\s\-&(/])(\p{L})/gu, (_, gap: string, letter: string) => gap + letter.toUpperCase()).replace(/\b(?:And|Of|The)\b/g, (w: string, i: number) => (i ? w.toLowerCase() : w));
}

/**
 * Whether there's anything to judge a stay on by itself (owner, 4 Dec 2026: never fill missing facts with the same
 * number): a price, a class, a brand, or a style we can tell from its name. An OpenStreetMap hotel needs to be a brand
 * we know (a hundred hotels all showing the same number for their stars would say nothing), so the rest show their
 * stars. A stay with none of these still gets a score when you or a friend have something to say about it
 * (`Verdict.personal`, lib/recommend.ts); otherwise it shows "No score yet".
 */
export function canScoreStay(s: PlaceStay): boolean {
  const info = hotelInfo({ name: s.name, type: s.type, priceFrom: parsePrice(s.sub), styles: s.styles, tier: s.tier });
  if (s.source === 'osm') return !!info.brand;
  return parsePrice(s.sub) != null || info.tier != null || info.styles.length > 0 || !!info.brand;
}

/** "from £240 a night…" → 240. */
const parsePrice = (sub: string | null) => {
  const m = sub?.match(/£\s?(\d+)/);
  return m ? Number(m[1]) : null;
};

/** One stay on a place page by name (case and accents don't matter). */
export function findPlaceStay(slug: string, name: string): PlaceStay | null {
  const k = plain(name);
  return staysFor(slug).find((s) => plain(s.name) === k) ?? null;
}

/** A hotel anywhere in the app's knowledge, for "Hotels you love" search. */
export type HotelHit = {
  name: string;
  type: string;
  /** "Kissamos, Crete" */
  where: string;
  /** The place page it's on, or null for stays only in the guide. */
  slug: string | null;
  /** The place (page name or guide area) and its country. */
  place: string;
  country: string;
  priceFrom: number | null;
};

let everything: HotelHit[] | null = null;
// Each hotel's words tidied once (same order as `everything`), so a search doesn't redo it for ~11,000 hotels per letter.
let prepared: PreparedStay[] = [];
function allHotels(): HotelHit[] {
  if (everything) return everything;
  const seen = new Set<string>();
  const list: HotelHit[] = [];
  // A place's own stays and catalogue first, so a hotel is listed under its own page (Ikos Porto Petro under Mallorca,
  // not Deià, whose page also shows Mallorca's guide stays); guide stays after.
  const ordered = [false, true].flatMap((guide) => places.flatMap((p) => staysFor(p.slug).filter((s) => (s.source === 'guide') === guide).map((s) => ({ p, s }))));
  for (const { p, s } of ordered) {
    const country = p.region.split(',').pop()?.trim() ?? p.region;
    {
      const k = plain(s.name);
      if (seen.has(k)) continue;
      seen.add(k);
      const price = s.sub?.match(/£\s?(\d+)/);
      list.push({ name: s.name, type: s.type, where: s.area ? `${s.area}, ${p.name}` : p.name, slug: p.slug, place: p.name, country, priceFrom: price ? Number(price[1]) : null });
    }
  }
  // Stays in guide areas without a page of their own.
  for (const [area, country, , stays] of STAY_GUIDE) {
    for (const raw of stays.split('|')) {
      const name = guideName(raw);
      const k = plain(name);
      if (seen.has(k)) continue;
      seen.add(k);
      list.push({ name, type: GUIDE_KINDS[raw[0]] ?? 'Hotel', where: `${area}, ${country}`, slug: null, place: area, country, priceFrom: null });
    }
  }
  everything = list;
  prepared = list.map((h) => prepareStay({ name: h.name, where: `${h.where} ${h.country}` }));
  return list;
}

/** Hotels for what's typed, best first: forgiving of partial names, slips and sound-alikes (lib/stayQuery.ts). */
export function searchHotels(query: string, limit = 12): HotelHit[] {
  const q = query.trim().length >= 2 ? prepareQuery(query) : null;
  if (!q) return [];
  return allHotels()
    .map((h, i) => ({ h, i, r: rankPrepared(q, prepared[i]) }))
    .filter((x): x is { h: HotelHit; i: number; r: number } => x.r != null)
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.h);
}

/** The place page for a place name someone typed ("Chania" → Crete), if we have one. */
export function slugForPlaceName(name: string): string | null {
  const k = plain(name).replace(/^the /, '');
  if (!k) return null;
  const direct = places.find((p) => plain(p.name).replace(/^the /, '') === k);
  if (direct) return direct.slug;
  // A town in a place's guide area ("Elounda" → Crete).
  for (const p of places) {
    if (guideAreasFor(p.slug).some(([area, , near]) => plain(area) === k || near.split('|').some((n) => plain(n) === k))) return p.slug;
  }
  // A town in the catalogue ("Kissamos" → Crete).
  for (const [slug, rows] of Object.entries(STAY_CATALOG)) if (rows.some((r) => plain(r[3]).split(/,\s*/).includes(k))) return slug;
  return null;
}
