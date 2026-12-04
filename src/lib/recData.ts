import { sampleWouldReturn } from './friendTrips';
import { findSampleStay, isCitySlug, parseStaySub, stayKind } from './placeFeatures';
import { placeDetails } from './placeDetails';
import { staysFor } from './placeStays';
import type { FriendPick, StayCandidate } from './recommend';
import { getPerson } from './samplePeople';
import { friendsFeed } from './sample';

/**
 * The data side of recommendations (lib/recommend.ts): what's typical in each destination, a stay in the scorer's
 * terms, and friends' stays and restaurants as "picks". Pure (tests use it with the sample places).
 */

const typical = new Map<string, number | null>();
/** The typical price a night of a destination's hand-picked stays (the median), or null. */
export function typicalPrice(slug: string): number | null {
  if (!typical.has(slug)) {
    const prices = staysFor(slug)
      .filter((s) => s.source === 'page' || s.source === 'catalog')
      .map((s) => parseStaySub(s.sub).priceFrom)
      .filter((p): p is number => p != null)
      .sort((a, b) => a - b);
    typical.set(slug, prices.length ? prices[Math.floor(prices.length / 2)] : null);
  }
  return typical.get(slug)!;
}

/** How pricey a hotel you stayed at or saved is for its own destination (log of price ÷ typical), when we know it. */
export function relPriceOf(name: string, slug?: string | null): { relPrice: number | null; known: ReturnType<typeof findSampleStay> } {
  const known = findSampleStay(name, slug);
  const t = known ? typicalPrice(known.slug) : null;
  return { relPrice: known?.priceFrom != null && t ? Math.log(known.priceFrom / t) : null, known };
}

/** A place page's stay in the scorer's terms. */
export function stayCandidate(
  stay: { name: string; type: string; sub: string | null; styles?: StayCandidate['styles']; tier?: number | null; source?: StayCandidate['source']; stars?: number | null },
  slug: string | null,
): StayCandidate {
  const { priceFrom } = parseStaySub(stay.sub);
  return { name: stay.name, type: stay.type, kind: stayKind(stay.type), priceFrom, typical: slug ? typicalPrice(slug) : null, slug, city: slug ? isCitySlug(slug) : false, styles: stay.styles, tier: stay.tier, source: stay.source, stars: stay.stars };
}

let samplePicks: FriendPick[] | null = null;
/**
 * The example friends' stays ("Maya stayed") and restaurant picks, from the place pages and the friends feed. Only the
 * seven example friends (owner, 4 Dec 2026: "Mum stayed" and "You stayed" in the sample text aren't friends), each
 * marked as an example.
 */
export function sampleFriendPicks(): FriendPick[] {
  if (samplePicks) return samplePicks;
  const out: FriendPick[] = [];
  const isFriend = (name: string | null): name is string => !!name && !!getPerson(name);
  for (const [slug, d] of Object.entries(placeDetails)) {
    for (const s of d.stays) {
      const { friend } = parseStaySub(s.sub);
      if (isFriend(friend)) out.push({ friend, kind: 'stay', name: s.name, slug, score: s.score, back: s.score != null ? sampleWouldReturn(s.score) : null, example: true });
    }
    for (const e of d.eats) if (isFriend(e.from)) out.push({ friend: e.from, kind: 'eat', name: e.name, slug, score: e.score, back: e.score != null ? sampleWouldReturn(e.score) : null, example: true });
  }
  for (const f of friendsFeed) {
    if (f.stayName && isFriend(f.who) && !out.some((p) => p.friend === f.who && p.name === f.stayName)) {
      out.push({ friend: f.who, kind: 'stay', name: f.stayName, slug: f.slug || null, score: f.stayScore, back: f.stayScore != null ? sampleWouldReturn(f.stayScore) : null, example: true });
    }
  }
  samplePicks = out;
  return out;
}

/** A real friend's trip as picks: where they stayed (their score) and the restaurants they listed as their best. */
export function picksFromTrip(t: { who: string; slug: string; score: number; wouldReturn?: boolean | null; stay: { name: string; score: number | null; wouldReturn?: boolean | null } | null; eats: { name: string }[] }): FriendPick[] {
  const slug = t.slug || null;
  const out: FriendPick[] = [];
  if (t.stay?.name) out.push({ friend: t.who, kind: 'stay', name: t.stay.name, slug, score: t.stay.score ?? (t.stay.wouldReturn ? 8.8 : null), back: t.stay.wouldReturn ?? null });
  // A restaurant on their list of best ones: as good as their trip, at least a recommendation.
  for (const e of t.eats) out.push({ friend: t.who, kind: 'eat', name: e.name, slug, score: t.score >= 8 ? t.score : null, back: t.wouldReturn ?? null });
  return out;
}

/** A sample restaurant's description, for its kind of food. */
export function eatText(name: string, slug?: string | null): { text: string; priceLevel: number | null } {
  const order = slug && placeDetails[slug] ? [slug, ...Object.keys(placeDetails)] : Object.keys(placeDetails);
  const k = name.trim().toLowerCase();
  for (const s of order) {
    const e = placeDetails[s]?.eats.find((x) => x.name.trim().toLowerCase() === k);
    if (e) return { text: e.what ?? '', priceLevel: e.priceLevel };
  }
  return { text: '', priceLevel: null };
}
