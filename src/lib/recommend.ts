import type { Companions } from './trips';
import { brandById, hotelInfo, hotelKey, styleOverlap, type HotelStyle, type HotelTaste, type LovedHotel } from './hotels';

/**
 * Hotel and restaurant recommendations (owner, 1 Dec 2026: "Four Seasons Maldives ranked low even though I loved Four
 * Seasons Orlando… a loved hotel should clearly influence what we recommend… friends with similar taste should rank a
 * bit higher"). Each hotel or restaurant starts from a quality baseline and gains or loses points from each signal
 * below; the total is your score out of 10 and the order you see them in. The strongest true reason is shown with it.
 * Pure (tests/recommend.test.mjs). Every weight is here, in one place, to tune.
 */
export const WEIGHTS = {
  /** Quality baseline before anything about you: a neutral 7.3, a touch higher for a higher class of hotel. */
  base: { neutral: 7.3, perClass: 0.15, min: 6.9, max: 7.8, eat: 7.2, fineDining: 0.2 },
  /** Hotels you loved or stayed at (strongest). */
  own: {
    sameHotel: 2.4, // you loved this very hotel
    sameBrand: 2.0, // the same brand, anywhere in the world (Four Seasons Orlando → Four Seasons Maldives)
    sameGroup: 0.8, // the same hotel group (Ritz-Carlton → St. Regis)
    similar: 1.4, // a similar hotel: class, style and how pricey it is for its destination (Ikos → Daios Cove); from likeness 0.4 up
    toldBrand: 0.85, // a brand you told us you love is an idea of a hotel, not a stay: hotels like it count a little less
    dislikedBrand: -1.5, // a brand you rated low
    dislikedSimilar: -0.8, // very like a hotel you rated low
  },
  /** What you've told us about a particular hotel. */
  feedback: { saved: 0.8, savedBrand: 0.3, notForMe: -4, notForMeSimilar: -0.6 },
  /**
   * Friends (medium: above taste and price, below your own loved hotels). One friend who loved it counts
   * other + (similar − other) × likeness², so a friend with your taste counts up to 1.5 and others about 0.5; more
   * friends add with diminishing returns, up to cap. A friend's poor score counts against it a little.
   */
  friends: { similar: 1.5, other: 0.5, more: [1, 0.55, 0.35, 0.25, 0.15], cap: 2.2, poor: -0.6, similarTaste: 0.72 },
  /** Your kind of holiday (beaches, food, islands…) → the hotel's setting and style. */
  taste: 0.6,
  /** How pricey it is against what you usually go for (no place is ruled out). */
  price: { comfort: 0.25, pricier: -1.0, overBudget: -1.0, value: 0.15 },
  /** Who you travel with (families → family resorts, couples → villas and boutique hotels). */
  context: 0.35,
  /** The kind of stay you rate well (villas, B&Bs…). */
  kindOfStay: 0.35,
  /** Restaurants: same idea, their own sizes. */
  eat: { sameEat: 2.2, sameCuisine: 0.9, saved: 0.8, food: 0.5, vibe: 0.3, priceComfort: 0.2, pricier: -0.6 },
  /** Variety: a hotel of the same brand as one just above it loses this much in the order (not its score). */
  variety: { brand: 0.6, style: 0.25, cuisine: 0.3, depth: 10, maxDrop: 0.15, perChain: 2 },
  /** Scores level off above 9 and never reach 10. */
  top: { soft: 9, slope: 0.45, max: 9.9 },
};

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// ---------------------------------------------------------------------------
// Friends
// ---------------------------------------------------------------------------

/** A friend's stay or restaurant: who, where, their score (null = recommended without one) and whether they'd go back. */
export type FriendPick = { friend: string; kind: 'stay' | 'eat'; name: string; slug: string | null; score: number | null; back?: boolean | null };
/** A friend's rating of a place (for how alike your tastes are). */
export type FriendPlaceRating = { friend: string; placeKey: string; score: number; tags?: Record<string, number> };

/** Cosine similarity that keeps signs: −1 (opposite tastes) to 1 (the same). */
function signedSimilarity(a: Record<string, number>, b: Record<string, number>): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const v of Object.values(a)) na += v * v;
  for (const [k, v] of Object.entries(b)) {
    nb += v * v;
    dot += (a[k] ?? 0) * v;
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/**
 * How alike each friend's taste is to yours, 0–1 (0.5 = can't tell): the kinds of places they love against the kinds
 * you love, how closely they scored places you've both been, and hotels you both loved.
 */
export function friendSimilarities(
  ratings: FriendPlaceRating[],
  you: { tags: Record<string, number>; been: Record<string, number>; confidence: number; lovedHotels: string[] },
  picks: FriendPick[] = [],
): Record<string, number> {
  const out: Record<string, number> = {};
  const byFriend = new Map<string, FriendPlaceRating[]>();
  for (const r of ratings) byFriend.set(r.friend, [...(byFriend.get(r.friend) ?? []), r]);
  for (const f of new Set(picks.map((p) => p.friend))) if (!byFriend.has(f)) byFriend.set(f, []);
  for (const [friend, list] of byFriend) {
    // Their taste: how much they love each kind of place (scores above 7 count for, below against).
    const theirs: Record<string, number> = {};
    for (const r of list) for (const [t, v] of Object.entries(r.tags ?? {})) theirs[t] = (theirs[t] ?? 0) + (r.score - 7) * v;
    const alike = list.length ? signedSimilarity(you.tags, theirs) * Math.max(0.3, you.confidence) * Math.min(1, list.length / 2) : 0;
    const shared = list.filter((r) => you.been[r.placeKey] != null);
    const agree = shared.length ? Math.min(1, shared.length / 3) * (1 - shared.reduce((a, r) => a + Math.abs(r.score - you.been[r.placeKey]), 0) / shared.length / 1.5) : 0;
    const bothLoved = picks.filter((p) => p.friend === friend && p.kind === 'stay' && (p.score ?? 0) >= 8.5 && you.lovedHotels.includes(hotelKey(p.name))).length;
    out[friend] = clamp(0.5 + 0.5 * alike + 0.3 * agree + 0.2 * bothLoved, 0, 1);
  }
  return out;
}

/** What friends make of one hotel or restaurant: points, and the line that says so. */
function friendsPart(picks: FriendPick[], sim: Record<string, number>): { value: number; reason: string | null } {
  const W = WEIGHTS.friends;
  const best = new Map<string, number>();
  for (const p of picks) {
    const s = sim[p.friend] ?? 0.5;
    let v: number;
    if (p.score != null && p.score < 6.5) v = W.poor * Math.min(1, (6.5 - p.score) / 2);
    else {
      // How much they loved it: 7 → 0, 9.5 → 1 (a recommendation without a score counts as 0.6), and going back adds a bit.
      const love = clamp((p.score != null ? (p.score - 7) / 2.5 : 0.6) + (p.back ? 0.15 : 0), 0, 1);
      v = (W.other + (W.similar - W.other) * s * s) * love;
    }
    if (!best.has(p.friend) || Math.abs(v) > Math.abs(best.get(p.friend)!)) best.set(p.friend, v);
  }
  const ups = [...best.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const downs = [...best.values()].filter((v) => v < 0);
  const value = Math.min(W.cap, ups.reduce((a, [, v], i) => a + v * (W.more[i] ?? 0.1), 0)) + downs.reduce((a, v) => a + v, 0);
  if (!ups.length) return { value, reason: null };
  const [top] = ups[0];
  const topPick = picks.find((p) => p.friend === top);
  const lovers = ups.filter(([, v]) => v >= 0.25).length;
  const reason =
    lovers >= 2
      ? `${top} and ${lovers - 1} more ${lovers === 2 ? 'friend' : 'friends'} loved it`
      : (sim[top] ?? 0.5) >= W.similarTaste
        ? `${top} loved it, and your taste is similar`
        : topPick?.score != null
          ? `${top} gave it ${topPick.score.toFixed(1)}`
          : `Recommended by ${top}`;
  return { value, reason };
}

// ---------------------------------------------------------------------------
// You
// ---------------------------------------------------------------------------

/** Everything about you the scores need (built once per taste profile; lib/taste.tsx). */
export type RecContext = {
  hotels: HotelTaste;
  /** Your kinds of holiday ("beach": 1.2…). */
  tags: Record<string, number>;
  companions: Partial<Record<Companions, number>>;
  confidence: number;
  /** How you rate each kind of stay ("Villa": +1.2…). */
  stayTypes: Record<string, number>;
  friendSim: Record<string, number>;
  picks: FriendPick[];
  /** Restaurants you loved (from your trips' best restaurants) and saved. */
  eats: { loved: { name: string; text: string; priceLevel: number | null }[]; saved: string[] };
};

/**
 * Everything about you the scores need, from your taste profile (lib/match.ts) plus friends' picks and their ratings
 * (to tell which friends share your taste) and the restaurants you loved and saved.
 */
export function recContext(
  profile: { hotels: HotelTaste; tags: Record<string, number>; companions: Partial<Record<Companions, number>>; confidence: number; been: Record<string, number>; stayTypes?: Record<string, number> },
  extras: { picks?: FriendPick[]; friendRatings?: FriendPlaceRating[]; eats?: RecContext['eats'] } = {},
): RecContext {
  const picks = extras.picks ?? [];
  const lovedHotels = profile.hotels.lovedHotels.map((h) => hotelKey(h.name));
  return {
    hotels: profile.hotels,
    tags: profile.tags,
    companions: profile.companions,
    confidence: profile.confidence,
    stayTypes: profile.stayTypes ?? {},
    picks,
    friendSim: friendSimilarities(extras.friendRatings ?? [], { tags: profile.tags, been: profile.been, confidence: profile.confidence, lovedHotels }, picks),
    eats: extras.eats ?? { loved: [], saved: [] },
  };
}

/** A hotel to score: its name, kind, price a night, the typical price where it is, and what we know about it. */
export type StayCandidate = {
  name: string;
  /** Its own word for it (Hotel, Villa, Apartment, Riad…). */
  type: string;
  /** The kind you can pick on a trip (Hotel, Airbnb, Villa, B&B, Other), for the kinds of stay you rate well. */
  kind?: string;
  priceFrom: number | null;
  /** The typical price a night at this destination (to judge how pricey it is there), or null. */
  typical: number | null;
  slug: string | null;
  city?: boolean;
  styles?: HotelStyle[];
  tier?: number | null;
};

export type Verdict = {
  score: number;
  /** Unrounded, for the order. */
  raw: number;
  reason: string | null;
  against: boolean;
  /** What moved it, biggest first ("Because you loved Four Seasons Orlando", +2.0). */
  parts: { label: string; value: number }[];
};

/** Holiday types → the hotel styles that suit them. */
const TAG_STYLES: Record<string, Partial<Record<HotelStyle, number>>> = {
  beach: { resort: 1, villas: 0.6, allinclusive: 0.4 },
  island: { resort: 0.8, villas: 0.8 },
  tropical: { villas: 0.9, resort: 0.8 },
  coast: { resort: 0.6, boutique: 0.4 },
  wellness: { wellness: 1, resort: 0.3 },
  family: { family: 1, allinclusive: 0.6, resort: 0.4 },
  themeparks: { family: 0.8, resort: 0.4 },
  city: { city: 1, design: 0.5, boutique: 0.4 },
  culture: { heritage: 0.8, boutique: 0.5 },
  history: { heritage: 1, boutique: 0.3 },
  food: { boutique: 0.5, design: 0.3 },
  luxury: { villas: 0.7, wellness: 0.4, heritage: 0.3 },
  slow: { boutique: 0.8, villas: 0.5, wellness: 0.4 },
  nightlife: { design: 0.7, city: 0.4 },
  countryside: { boutique: 0.6, heritage: 0.5, villas: 0.4 },
  mountains: { boutique: 0.4, wellness: 0.4 },
  ski: { boutique: 0.4, wellness: 0.4 },
};

/** A phrase for a style, for "Beach & pool resort, your kind of trip". */
const STYLE_PHRASE: Record<HotelStyle, string> = {
  resort: 'A beach and pool resort',
  villas: 'Private villas',
  wellness: 'Spa and wellness',
  family: 'Great with kids',
  design: 'A design hotel',
  boutique: 'Small and boutique',
  heritage: 'A grand old hotel',
  city: 'A city hotel',
  allinclusive: 'All-inclusive',
};

/** How well a hotel's styles suit your kinds of holiday: −0.3 (nothing in common) to 1, and its best style. */
function tasteAffinity(tags: Record<string, number>, styles: HotelStyle[]): { value: number; style: HotelStyle | null } {
  const top = Math.max(0, ...Object.values(tags));
  if (top <= 0 || !styles.length) return { value: 0, style: null };
  let best = 0;
  let style: HotelStyle | null = null;
  for (const s of styles) {
    let v = 0;
    for (const [t, w] of Object.entries(tags)) if (w > 0) v += (w / top) * (TAG_STYLES[t]?.[s] ?? 0);
    v = Math.min(1, v);
    if (v > best) {
      best = v;
      style = s;
    }
  }
  return { value: best > 0.15 ? best : -0.3 * (1 - best / 0.15), style };
}

/** How alike two hotels are, 0–1: class, style and how pricey each is for its own destination. */
export function hotelSimilarity(a: { tier: number | null; styles: HotelStyle[]; relPrice?: number | null }, b: { tier: number | null; styles: HotelStyle[]; relPrice?: number | null }): number {
  const tier = a.tier == null || b.tier == null ? 0.5 : [1, 0.6, 0.15][Math.min(2, Math.abs(a.tier - b.tier))];
  const known = a.styles.length > 0 && b.styles.length > 0;
  const style = known ? styleOverlap(a.styles, b.styles) : 0.3;
  const price = a.relPrice != null && b.relPrice != null ? Math.exp(-(((a.relPrice - b.relPrice) / 0.5) ** 2)) : 0.6;
  const sim = 0.35 * tier + 0.45 * style + 0.2 * price;
  // Nothing in common in style (a boutique hotel against a big family resort) halves it.
  return known && style === 0 ? sim * 0.5 : sim;
}

function finish(base: number, parts: { label: string; value: number; reason?: string | null; against?: boolean }[]): Verdict {
  const sum = parts.reduce((a, p) => a + p.value, 0);
  let raw = base + sum;
  if (raw > WEIGHTS.top.soft) raw = WEIGHTS.top.soft + (raw - WEIGHTS.top.soft) * WEIGHTS.top.slope;
  raw = clamp(raw, 1, WEIGHTS.top.max);
  // The reason: the biggest thing for it, or (when it scores below where it started) the biggest thing against it.
  const pros = parts.filter((p) => p.value > 0.15 && p.reason).sort((a, b) => b.value - a.value);
  const cons = parts.filter((p) => p.value < -0.15 && p.reason).sort((a, b) => a.value - b.value);
  const lead = sum < -0.3 && cons.length && (!pros.length || -cons[0].value > pros[0].value) ? cons[0] : (pros[0] ?? null);
  return {
    score: Math.round(raw * 10) / 10,
    raw,
    reason: lead?.reason ?? null,
    against: !!lead && lead.value < 0,
    parts: parts
      .filter((p) => Math.abs(p.value) >= 0.05)
      .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
      .map((p) => ({ label: p.label, value: Math.round(p.value * 100) / 100 })),
  };
}

/** Your score for one hotel, villa or Airbnb, the main reason, and what moved it. */
export function scoreStay(ctx: RecContext, c: StayCandidate): Verdict {
  const W = WEIGHTS;
  const t = ctx.hotels;
  const raw0 = hotelInfo({ name: c.name, type: c.type, priceFrom: c.priceFrom, city: c.city, styles: c.styles, tier: c.tier });
  // A brand's usual styles, fitted to where this one is: no "beach resort" in Lisbon, no "city hotel" on Mallorca.
  const fitted = raw0.brand && !c.styles?.length ? raw0.styles.filter((st) => (c.city ? !['resort', 'villas', 'allinclusive'].includes(st) : st !== 'city')) : raw0.styles;
  const info = { ...raw0, styles: fitted.length ? fitted : raw0.styles };
  const rel = c.priceFrom != null && c.typical ? Math.log(c.priceFrom / c.typical) : null;
  const me = { tier: info.tier, styles: info.styles, relPrice: rel };
  const k = hotelKey(c.name);
  const parts: { label: string; value: number; reason?: string | null; against?: boolean }[] = [];
  const base = clamp(W.base.neutral + W.base.perClass * ((info.tier ?? 3) - 3), W.base.min, W.base.max);

  // 1. Hotels you loved or stayed at.
  const lovedSame = t.lovedHotels.find((h) => hotelKey(h.name) === k);
  if (lovedSame) parts.push({ label: 'You loved it', value: W.own.sameHotel, reason: 'You loved it' });
  else {
    const brandLove = info.brand ? t.brands[info.brand.id] : undefined;
    if (info.brand && brandLove != null && brandLove > 0.3) {
      const via = t.lovedStay[info.brand.id];
      const told = t.toldBrands.includes(info.brand.id);
      const text = via && hotelKey(via) !== k ? `Because you loved ${via}` : told ? `${info.brand.name}, a brand you love` : `Because you loved ${info.brand.name}`;
      parts.push({ label: text, value: W.own.sameBrand * Math.tanh(brandLove), reason: text });
    } else if (info.brand && brandLove != null && brandLove < -0.3) {
      const text = `Not your favourite brand (${info.brand.name})`;
      parts.push({ label: text, value: W.own.dislikedBrand * Math.tanh(-brandLove), reason: text, against: true });
    } else {
      // The same hotel group as a brand you love.
      const group = info.brand?.group;
      const groupLove = group ? Math.max(0, ...Object.entries(t.brands).filter(([id, v]) => v > 0.3 && brandById(id)?.group === group).map(([, v]) => Math.tanh(v))) : 0;
      const groupBrand = group ? Object.entries(t.brands).find(([id, v]) => v > 0.3 && brandById(id)?.group === group) : undefined;
      // A hotel like one you loved (the brands you told us count as one of theirs).
      const anchors: (LovedHotel & { via: string })[] = [
        ...t.lovedHotels.map((h) => ({ ...h, via: h.name })),
        ...t.toldBrands.map((id) => brandById(id)).filter((b): b is NonNullable<typeof b> => !!b).map((b) => ({ name: b.name, tier: b.tier, styles: b.styles, priceFrom: null, relPrice: null, strength: W.own.toldBrand, via: b.name })),
      ];
      let best = 0;
      let alike = 0; // how alike they really are, before how strongly you loved it
      let like: (typeof anchors)[number] | null = null;
      for (const a of anchors) {
        const raw = hotelSimilarity(me, a);
        const s = raw * (a.strength ?? 1);
        if (s > best) {
          best = s;
          alike = raw;
          like = a;
        }
      }
      const similarValue = best >= 0.4 ? W.own.similar * clamp((best - 0.4) / 0.45, 0, 1) : 0;
      if (groupLove > 0 && W.own.sameGroup * groupLove >= similarValue && groupBrand) {
        const b = brandById(groupBrand[0])!;
        const text = `Same group as ${t.lovedStay[b.id] ?? b.name}, which you loved`;
        parts.push({ label: text, value: W.own.sameGroup * groupLove, reason: text });
      } else if (like && similarValue > 0) {
        const text = t.toldBrands.some((id) => brandById(id)?.name === like.via) ? `Like ${like.via}, which you love` : `Similar to ${like.via}`;
        parts.push({ label: text, value: similarValue, reason: alike >= 0.6 && best >= 0.5 ? text : null });
      }
    }
    // Very like a hotel you didn't enjoy.
    const poor = t.dislikedHotels.map((h) => ({ h, s: hotelSimilarity(me, h) })).sort((a, b) => b.s - a.s)[0];
    if (poor && poor.s >= 0.6) parts.push({ label: `Like ${poor.h.name}, which you didn't enjoy`, value: W.own.dislikedSimilar * poor.s, reason: `Like ${poor.h.name}, which you didn't enjoy`, against: true });
  }

  // 2. What you've told us about this hotel.
  if (t.notForMe.some((h) => hotelKey(h.name) === k)) parts.push({ label: 'You said it’s not for you', value: W.feedback.notForMe, reason: 'You said it’s not for you', against: true });
  else {
    const nfm = t.notForMe.map((h) => hotelSimilarity(me, h)).sort((a, b) => b - a)[0] ?? 0;
    if (nfm >= 0.7) parts.push({ label: 'Like one you said isn’t for you', value: W.feedback.notForMeSimilar * nfm });
  }
  if (t.saved.includes(k)) parts.push({ label: 'You saved it', value: W.feedback.saved, reason: 'You saved it' });
  else if (info.brand && (t.savedBrands[info.brand.id] ?? 0) > 0.3 && !(t.brands[info.brand.id] > 0.3)) parts.push({ label: `You saved a ${info.brand.name}`, value: W.feedback.savedBrand });

  // 3. Friends.
  const f = friendsPart(ctx.picks.filter((p) => p.kind === 'stay' && hotelKey(p.name) === k && (!p.slug || !c.slug || p.slug === c.slug)), ctx.friendSim);
  if (f.value) parts.push({ label: f.reason ?? 'Friends', value: f.value, reason: f.reason, against: f.value < 0 });

  // 4. Your kind of holiday (gentler while we know little about you).
  const aff = tasteAffinity(ctx.tags, info.styles);
  if (aff.value) {
    const text = aff.style ? `${STYLE_PHRASE[aff.style]}, your kind of trip` : null;
    parts.push({ label: text ?? 'Not much like your kind of trip', value: W.taste * aff.value * Math.max(0.5, ctx.confidence), reason: aff.value >= 0.6 ? text : null });
  }

  // 5. Price: against your budget if you told us one, else against how pricey your favourites were for where they were.
  if (t.told && t.band && c.priceFrom != null) {
    const [lo, hi] = t.band;
    if (c.priceFrom > hi * 1.1) {
      const over = W.price.overBudget * Math.min(1, Math.log(c.priceFrom / hi) / 0.9);
      parts.push({ label: 'Over your budget', value: over, reason: 'Over your budget', against: true });
    } else if (c.priceFrom >= lo * 0.8) {
      const lux = (info.tier ?? 0) >= 4;
      parts.push({ label: lux ? 'Luxury within your budget' : 'Within your budget', value: W.price.comfort + (lo === 0 ? W.price.value : 0), reason: lux || lo === 0 ? (lux ? 'Luxury within your budget' : 'Good value, within your budget') : null });
    }
  } else if (t.told && t.band && c.priceFrom == null && info.tier != null) {
    // No price yet: judge it on its class (a 5-star is rarely good value), at half strength.
    const guess = [0, 90, 150, 250, 450, 900][info.tier];
    if (guess > t.band[1] * 1.1) parts.push({ label: 'Probably over your budget', value: 0.5 * W.price.overBudget * Math.min(1, Math.log(guess / t.band[1]) / 0.9), reason: 'Probably over your budget', against: true });
  } else if (t.relLevel != null && rel != null) {
    const d = rel - t.relLevel;
    if (d > 0.35) parts.push({ label: 'Pricier than you usually go for', value: W.price.pricier * Math.min(1, (d - 0.35) / 0.9), reason: 'Pricier than you usually go for', against: true });
    else if (d >= -0.45) parts.push({ label: 'Your usual kind of price', value: W.price.comfort + (t.relLevel < -0.15 && rel < 0 ? W.price.value : 0), reason: t.relLevel < -0.15 && rel < -0.15 ? 'Good value for where it is' : null });
  }

  // 6. The kind of stay you rate well (or don't).
  const kindName = c.kind ?? c.type;
  const kind = ctx.stayTypes[kindName];
  if (kind != null && Math.abs(kind) > 0.2 && kindName !== 'Other') {
    const word = kindName === 'B&B' ? 'B&Bs' : kindName === 'Airbnb' ? 'Airbnbs' : `${kindName.toLowerCase()}s`;
    const text = kind > 0 ? `You rate ${word} highly` : `You rate ${word} less well`;
    parts.push({ label: text, value: W.kindOfStay * Math.tanh(kind), reason: Math.abs(kind) > 0.6 ? text : null, against: kind < 0 });
  }

  // 7. Who you travel with.
  const main = (Object.entries(ctx.companions) as [Companions, number][]).sort((a, b) => b[1] - a[1])[0];
  if (main && main[1] >= 0.4) {
    if (main[0] === 'family' && (info.styles.includes('family') || info.styles.includes('allinclusive'))) parts.push({ label: 'Great with kids, like your family trips', value: W.context, reason: 'Great with kids, like your family trips' });
    if (main[0] === 'partner' && ['villas', 'boutique', 'wellness', 'design'].some((s) => info.styles.includes(s as HotelStyle)) && !info.styles.includes('family')) parts.push({ label: 'Good for couples, like your trips', value: W.context * 0.8, reason: 'Good for couples, like your trips' });
    if (main[0] === 'friends' && ['design', 'city'].some((s) => info.styles.includes(s as HotelStyle))) parts.push({ label: 'Good with friends', value: W.context * 0.6 });
  }

  return finish(base, parts);
}

// ---------------------------------------------------------------------------
// Restaurants
// ---------------------------------------------------------------------------

/** Kinds of food, read from a restaurant's name and description. */
const CUISINES: [string, RegExp][] = [
  ['Seafood', /\b(fish|seafood|lobster|oyster|crab|prawn|sardine|octopus|catch|grilled fish|ceviche|clam)/],
  ['Italian', /\b(pizza|pasta|trattoria|osteria|risotto|gelato|focaccia|ristorante)/],
  ['Greek', /\b(taverna|meze|mezze|greek|souvlaki|gyros|raki|ouzo)/],
  ['Spanish', /\b(tapas|pintxos|paella|jamon|bodega|tortilla)/],
  ['Japanese', /\b(sushi|ramen|izakaya|kaiseki|tempura|sake|omakase)/],
  ['Fine dining', /\b(michelin|tasting menu|fine dining|starred|chef s table)/],
  ['Café', /\b(cafe|coffee|bakery|brunch|pastry|patisserie|cake|breakfast)/],
  ['Market', /\b(market|street food|hawker|food hall)/],
  ['Grill', /\b(steak|grill|bbq|barbecue|braai|asado)/],
  ['Local', /\b(local|traditional|family run|home cooking|grandmother|village)/],
  ['Wine', /\b(wine|winery|vineyard|bodega|cellar)/],
];
export function cuisinesOf(text: string): string[] {
  const t = plain(text);
  return CUISINES.filter(([, re]) => re.test(t)).map(([c]) => c);
}
const SEA = /\b(sea|beach|harbour|harbor|waterfront|bay|coast|sunset|cliff|port)\b/;

/** A restaurant to score. */
export type EatCandidate = { name: string; text: string; priceLevel: number | null; slug: string | null };

/** Your score for one restaurant, the main reason, and what moved it. */
export function scoreEat(ctx: RecContext, e: EatCandidate): Verdict {
  const W = WEIGHTS;
  const k = plain(e.name);
  const text = `${e.name} ${e.text}`;
  const cuisines = cuisinesOf(text);
  const parts: { label: string; value: number; reason?: string | null; against?: boolean }[] = [];
  const base = W.base.eat + (cuisines.includes('Fine dining') ? W.base.fineDining : 0);

  // 1. Restaurants you loved (your trips' best restaurants), and kinds of food you loved.
  const loved = ctx.eats.loved;
  if (loved.some((l) => plain(l.name) === k)) parts.push({ label: 'You loved it', value: W.eat.sameEat, reason: 'You loved it' });
  else if (cuisines.length) {
    let best: { name: string; share: number; cuisine: string } | null = null;
    for (const l of loved) {
      const theirs = cuisinesOf(`${l.name} ${l.text}`);
      const shared = cuisines.filter((c) => theirs.includes(c) && c !== 'Local');
      const share = shared.length / Math.max(1, Math.min(cuisines.length, theirs.length));
      if (shared.length && (!best || share > best.share)) best = { name: l.name, share, cuisine: shared[0] };
    }
    if (best) {
      const textR = `${best.cuisine}, like ${best.name}, which you loved`;
      parts.push({ label: textR, value: W.eat.sameCuisine * best.share, reason: textR });
    }
  }
  if (ctx.eats.saved.includes(k)) parts.push({ label: 'You saved it', value: W.eat.saved, reason: 'You saved it' });

  // 2. Friends.
  const f = friendsPart(ctx.picks.filter((p) => p.kind === 'eat' && plain(p.name) === k && (!p.slug || !e.slug || p.slug === e.slug)), ctx.friendSim);
  if (f.value) parts.push({ label: f.reason ?? 'Friends', value: f.value, reason: f.reason, against: f.value < 0 });

  // 3. How much food matters to you, and a setting that suits your kind of trip.
  const top = Math.max(0, ...Object.values(ctx.tags));
  if (top > 0) {
    const food = clamp((ctx.tags.food ?? 0) / top, 0, 1);
    parts.push({ label: food >= 0.6 ? 'Food is a big part of your trips' : 'Food', value: W.eat.food * (food - 0.35) * Math.max(0.5, ctx.confidence), reason: food >= 0.7 ? 'Food is a big part of your trips' : null });
    const beachy = Math.max(ctx.tags.beach ?? 0, ctx.tags.island ?? 0, ctx.tags.coast ?? 0) / top;
    if (beachy >= 0.5 && SEA.test(plain(text))) parts.push({ label: 'By the sea, like the trips you love', value: W.eat.vibe * beachy, reason: 'By the sea, like the trips you love' });
    const local = Math.max(ctx.tags.culture ?? 0, ctx.tags.slow ?? 0, ctx.tags.countryside ?? 0) / top;
    if (local >= 0.5 && cuisines.includes('Local')) parts.push({ label: 'Local and traditional', value: W.eat.vibe * local, reason: 'Local and traditional, your kind of place' });
  }

  // 4. Price: against the restaurants you loved, else the class of hotel you go for.
  const levels = loved.map((l) => l.priceLevel).filter((x): x is number => x != null);
  const usual = levels.length ? levels.reduce((a, b) => a + b, 0) / levels.length : ctx.hotels.tier != null ? clamp(ctx.hotels.tier - 1.5, 1, 4) : null;
  if (usual != null && e.priceLevel != null) {
    const d = e.priceLevel - usual;
    if (d > 1) parts.push({ label: 'Pricier than you usually go for', value: W.eat.pricier * Math.min(1, d - 1), reason: 'Pricier than you usually go for', against: true });
    else if (Math.abs(d) <= 0.75) parts.push({ label: 'Your usual kind of price', value: W.eat.priceComfort });
  }

  return finish(base, parts);
}

// ---------------------------------------------------------------------------
// Variety
// ---------------------------------------------------------------------------

/**
 * The order to show things in: best first, but a hotel of the same brand (or much the same style) as one just placed
 * above it gives way a little (more for each one), so the top isn't all one brand or one style (owner, 1 Dec 2026: "mix strong matches with
 * a few good alternatives"). Only the first `depth` places are reordered; scores don't change.
 */
export function withVariety<T>(
  items: T[],
  value: (x: T) => number,
  alike: (a: T, b: T) => number,
  chainOf?: (x: T) => string | null | undefined,
  depth = WEIGHTS.variety.depth,
): T[] {
  const V = WEIGHTS.variety;
  const pool = [...items].sort((a, b) => value(b) - value(a));
  const out: T[] = [];
  const used = new Map<string, number>();
  while (out.length < depth && pool.length) {
    const window = pool.slice(0, depth * 2);
    // At most two of one chain near the top (a third Iberostar waits), unless there's nothing else.
    const full = (x: T) => {
      const c = chainOf?.(x);
      return !!c && (used.get(c) ?? 0) >= V.perChain;
    };
    const open = window.some((x) => !full(x)) ? window.filter((x) => !full(x)) : window;
    // Otherwise variety only swaps near neighbours, so the scores on the list still read best first.
    const top = Math.max(...open.map(value));
    let pick = open[0];
    let bestV = -Infinity;
    for (const x of open) {
      if (value(x) < top - V.maxDrop) continue;
      // Each one already placed that it's like adds up, up to 1.5.
      const v = value(x) - Math.min(1.5, out.reduce((a, p) => a + alike(x, p), 0));
      if (v > bestV) {
        bestV = v;
        pick = x;
      }
    }
    pool.splice(pool.indexOf(pick), 1);
    out.push(pick);
    const c = chainOf?.(pick);
    if (c) used.set(c, (used.get(c) ?? 0) + 1);
  }
  return [...out, ...pool];
}

/** A hotel's chain, for "at most two of one chain near the top". */
export function stayChain(s: { name: string; type: string; styles?: HotelStyle[]; tier?: number | null }): string | null {
  return hotelInfo({ name: s.name, type: s.type, styles: s.styles, tier: s.tier }).brand?.id ?? null;
}

/** How much two hotels should give way to each other in the order (same brand, or the same styles). */
export function stayAlike(a: { name: string; styles?: HotelStyle[]; tier?: number | null; type: string }, b: typeof a): number {
  const ia = hotelInfo({ name: a.name, type: a.type, styles: a.styles, tier: a.tier });
  const ib = hotelInfo({ name: b.name, type: b.type, styles: b.styles, tier: b.tier });
  if (ia.brand && ia.brand.id === ib.brand?.id) return WEIGHTS.variety.brand;
  return ia.styles.length && styleOverlap(ia.styles, ib.styles) >= 0.99 ? WEIGHTS.variety.style : 0;
}

/** How much two restaurants should give way to each other (the same kind of food). */
export function eatAlike(a: { name: string; text: string }, b: { name: string; text: string }): number {
  const ca = cuisinesOf(`${a.name} ${a.text}`).filter((c) => c !== 'Local');
  const cb = cuisinesOf(`${b.name} ${b.text}`);
  return ca.length && ca.some((c) => cb.includes(c)) ? WEIGHTS.variety.cuisine : 0;
}

