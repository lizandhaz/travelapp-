import type { HotelStyle } from './hotels';
import { plain } from './knownPlaces';
import { placeDetails, type PlaceDetail } from './placeDetails';
import { getPlace, places } from './sample';
import { GUIDE_AREAS, STAY_CATALOG } from './stayCatalog';
import { STAY_GUIDE } from './stayGuide';
import { stayMatchRank } from './stayQuery';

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
  source: 'page' | 'catalog' | 'guide';
};

const GUIDE_KINDS: Record<string, string> = { '^': 'Villa', '+': 'B&B', '~': 'Other', '*': 'Other' };
const guideName = (raw: string) => (GUIDE_KINDS[raw[0]] ? raw.slice(1) : raw);

/** The stay guide's areas for a place: the same name, a town in it, or a hand-made alias. */
function guideAreasFor(slug: string) {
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
  cache.set(slug, out);
  return out;
}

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
  return list;
}

/** Hotels for what's typed, best first: forgiving of partial names, slips and sound-alikes (lib/stayQuery.ts). */
export function searchHotels(query: string, limit = 12): HotelHit[] {
  if (query.trim().length < 2) return [];
  return allHotels()
    .map((h, i) => ({ h, i, r: stayMatchRank(query, { name: h.name, where: `${h.where} ${h.country}` }) }))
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
