import type { Companions } from './trips';
import { brandById, hotelInfo, hotelKey, styleOverlap, type HotelStyle, type HotelTaste, type LovedHotel } from './hotels';
import { friendModel, friendsPart as friendsSay, type FriendModel } from './recFriends';
import { curve, REC } from './recWeights';

/**
 * Hotel and restaurant scores (owner, 1 Dec 2026: "Four Seasons Maldives ranked low even though I loved Four Seasons
 * Orlando"; rebuilt 4 Dec 2026 with the places engine: one way of scoring everything). Each hotel or restaurant starts
 * from what we know about it (its class, how pricey it is for where it is, how it got on our list), then each piece of
 * evidence adds or takes away points: hotels you loved and their brand anywhere, ones like them, what you told us,
 * friends (read against how they usually rate, trusted by how alike your tastes are), your kind of trip and the hotel
 * styles you like, the class and price you go for (judged for the destination), and who you travel with. A fixed curve
 * turns the total into the score. The strongest true reason is shown with it. Weights: lib/recWeights.ts.
 * Pure (tests/recommend.test.mjs, tests/recEngine.test.mjs).
 */

/** The weights older code and tests refer to, read from lib/recWeights.ts. */
export const WEIGHTS = {
  own: REC.stay.own,
  feedback: REC.stay.feedback,
  friends: { similar: REC.friends.up * REC.friends.maxShare, cap: REC.friends.up, similarTaste: (1 + REC.friends.similar.alike) / 2 },
  variety: REC.variety,
  top: { max: REC.curve.max },
};

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// ---------------------------------------------------------------------------
// Friends
// ---------------------------------------------------------------------------

/** A friend's stay or restaurant: who, where, their score (null = recommended without one) and whether they'd go back. */
export type FriendPick = { friend: string; kind: 'stay' | 'eat'; name: string; slug: string | null; score: number | null; back?: boolean | null; /** An example friend. */ example?: boolean };
/** A friend's rating of a place (for how alike your tastes are). */
export type FriendPlaceRating = { friend: string; placeKey: string; score: number; tags?: Record<string, number>; example?: boolean };

/** How alike each friend's taste is to yours, 0–1 (0.5 = can't tell), from lib/recFriends.ts. */
export function friendSimilarities(model: FriendModel): Record<string, number> {
  return Object.fromEntries(Object.entries(model).map(([f, i]) => [f, (1 + i.alike) / 2]));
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
  /** Friends' rating habits and trust. */
  friends: FriendModel;
  /** The same as 0–1 (0.5 = can't tell), for older code. */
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
  extras: { picks?: FriendPick[]; friendRatings?: FriendPlaceRating[]; eats?: RecContext['eats']; together?: Record<string, number> } = {},
): RecContext {
  const picks = extras.picks ?? [];
  const lovedHotels = profile.hotels.lovedHotels.map((h) => hotelKey(h.name));
  const friends = friendModel(extras.friendRatings ?? [], { tags: profile.tags, been: profile.been, confidence: profile.confidence, lovedHotels }, picks, extras.together ?? {}, hotelKey);
  return {
    hotels: profile.hotels,
    tags: profile.tags,
    companions: profile.companions,
    confidence: profile.confidence,
    stayTypes: profile.stayTypes ?? {},
    picks,
    friends,
    friendSim: friendSimilarities(friends),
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
  /** How it got on our list (lib/placeStays.ts): the place page's own, the catalogue, the stay guide, OpenStreetMap. */
  source?: 'page' | 'catalog' | 'guide' | 'osm';
  /** OpenStreetMap's stars, when it has them. */
  stars?: number | null;
};

export type Verdict = {
  score: number;
  /** Unrounded, for the order. */
  raw: number;
  /** 0–1: how much this score has to go on. */
  confidence: number;
  /** Where it started before anything about you. */
  start: number;
  /** True when something about you or your friends bears on it (a hotel with no facts of its own can still be scored then). */
  personal: boolean;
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
  romance: { boutique: 0.6, villas: 0.6 },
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

/**
 * How alike two hotels are, 0–1: class, styles and how pricey each is for its own destination. Only what we know about
 * both counts (owner, 4 Dec 2026: no guessing); with no styles on either it can't be "very like" (at most 0.6).
 */
export function hotelSimilarity(a: { tier: number | null; styles: HotelStyle[]; relPrice?: number | null }, b: { tier: number | null; styles: HotelStyle[]; relPrice?: number | null }): number {
  let sum = 0;
  let w = 0;
  if (a.tier != null && b.tier != null) {
    sum += 0.35 * [1, 0.6, 0.15, 0, 0][Math.min(4, Math.round(Math.abs(a.tier - b.tier)))];
    w += 0.35;
  }
  const known = a.styles.length > 0 && b.styles.length > 0;
  if (known) {
    sum += 0.45 * styleOverlap(a.styles, b.styles);
    w += 0.45;
  }
  if (a.relPrice != null && b.relPrice != null) {
    sum += 0.2 * Math.exp(-(((a.relPrice - b.relPrice) / 0.5) ** 2));
    w += 0.2;
  }
  if (w < 0.3) return 0;
  let sim = sum / w;
  // A different class of hotel is never "similar" (a 4-star package resort isn't like a Four Seasons): it can still
  // count a little for sharing a style, but not enough to be the reason.
  if (a.tier != null && b.tier != null && Math.abs(a.tier - b.tier) >= 1) sim = Math.min(sim, 0.55);
  // Nothing in common in style (a boutique hotel against a big family resort) halves it.
  if (known && styleOverlap(a.styles, b.styles) === 0) return sim * 0.5;
  return known ? sim : Math.min(0.6, sim);
}

/** `priority`: how readily it's chosen as the reason (things about your own hotels say more than a style match). */
type Piece = { label: string; value: number; reason?: string | null; against?: boolean; priority?: number };

function finish(start: number, parts: Piece[], confidence: number, personal: boolean): Verdict {
  const sum = parts.reduce((a, p) => a + p.value, 0);
  const raw = curve(start + sum);
  // The reason: the biggest thing for it, or (when it scores below where it started) the biggest thing against it.
  const pros = parts.filter((p) => p.value > 0.15 && p.reason).sort((a, b) => b.value * (b.priority ?? 1) - a.value * (a.priority ?? 1));
  const cons = parts.filter((p) => p.value < -0.15 && p.reason).sort((a, b) => a.value - b.value);
  const lead = sum < -0.3 && cons.length && (!pros.length || -cons[0].value > pros[0].value) ? cons[0] : (pros[0] ?? null);
  return {
    score: Math.round(raw * 10) / 10,
    raw,
    confidence: clamp(confidence, 0.05, 1),
    start: Math.round(start * 10) / 10,
    personal,
    reason: lead?.reason ?? null,
    against: !!lead && lead.value < 0,
    parts: parts
      .filter((p) => Math.abs(p.value) >= 0.05)
      .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
      .map((p) => ({ label: p.label, value: Math.round(p.value * 100) / 100 })),
  };
}

/** How much a destination's prices stretch a budget: a luxury budget in the Maldives isn't one in Lisbon. */
export function priceScale(typical: number | null): number {
  const P = REC.stay.price;
  return typical ? clamp((typical / P.globalTypical) ** P.scale, P.minScale, P.maxScale) : 1;
}

/** The hotel's facts as the scorer sees them (a brand's usual styles fitted to where it is). */
export function stayFacts(c: StayCandidate) {
  const raw0 = hotelInfo({ name: c.name, type: c.type, priceFrom: c.priceFrom, city: c.city, styles: c.styles, tier: c.tier });
  // A brand's usual styles, fitted to where this one is: no "beach resort" in Lisbon, no "city hotel" on Mallorca.
  const fitted = raw0.brand && !c.styles?.length ? raw0.styles.filter((st) => (c.city ? !['resort', 'villas', 'allinclusive'].includes(st) : st !== 'city')) : raw0.styles;
  return { ...raw0, styles: fitted.length ? fitted : raw0.styles };
}

/** Where a stay starts before anything about you (REC.stay.quality). */
export function stayStart(c: StayCandidate, info = stayFacts(c)): number {
  const Q = REC.stay.quality;
  const rel = c.priceFrom != null && c.typical ? Math.log(c.priceFrom / c.typical) : null;
  return (
    (info.tier != null ? Q.byTier[clamp(Math.round(info.tier), 1, 5) - 1] : Q.unknownTier) +
    (rel != null ? Q.relPrice * clamp(rel, -1, 1) : 0) +
    (info.brand ? Q.brand : 0) +
    (c.source ? (Q.source[c.source] ?? 0) : 0) +
    (c.stars != null ? Q.stars * (c.stars - 3) : 0)
  );
}

/** Your score for one hotel, villa or Airbnb, the main reason, and what moved it. */
export function scoreStay(ctx: RecContext, c: StayCandidate): Verdict {
  const S = REC.stay;
  const t = ctx.hotels;
  const info = stayFacts(c);
  const rel = c.priceFrom != null && c.typical ? Math.log(c.priceFrom / c.typical) : null;
  const me = { tier: info.tier, styles: info.styles, relPrice: rel };
  const k = hotelKey(c.name);
  const parts: Piece[] = [];
  const start = stayStart(c, info);
  let own = false;

  // 1. Hotels you loved or stayed at.
  const lovedSame = t.lovedHotels.find((h) => hotelKey(h.name) === k);
  if (lovedSame) {
    parts.push({ label: 'You loved it', value: S.own.sameHotel, reason: 'You loved it' });
    own = true;
  } else {
    const brandLove = info.brand ? t.brands[info.brand.id] : undefined;
    if (info.brand && brandLove != null && brandLove > 0.3) {
      const via = t.lovedStay[info.brand.id];
      const told = t.toldBrands.includes(info.brand.id);
      // (The hotel you stayed at itself says so, not "Because you loved Iberostar".)
      const text = via && hotelKey(via) === k ? 'You stayed here and liked it' : via ? `Because you loved ${via}` : told ? `${info.brand.name}, a brand you love` : `Because you loved ${info.brand.name}`;
      parts.push({ label: text, value: S.own.sameBrand * Math.tanh(brandLove), reason: text });
      own = true;
    } else if (info.brand && brandLove != null && brandLove < -0.3) {
      const text = `Not your favourite brand (${info.brand.name})`;
      parts.push({ label: text, value: S.own.dislikedBrand * Math.tanh(-brandLove), reason: text, against: true });
      own = true;
    } else {
      // The same hotel group as a brand you love.
      const group = info.brand?.group;
      const groupBrand = group ? Object.entries(t.brands).find(([id, v]) => v > 0.3 && brandById(id)?.group === group) : undefined;
      const groupLove = groupBrand ? Math.tanh(groupBrand[1]) : 0;
      // A hotel like one you loved (the brands you told us count as one of theirs).
      const anchors: (LovedHotel & { via: string })[] = [
        ...t.lovedHotels.map((h) => ({ ...h, via: h.name })),
        ...t.toldBrands.map((id) => brandById(id)).filter((b): b is NonNullable<typeof b> => !!b).map((b) => ({ name: b.name, tier: b.tier, styles: b.styles, priceFrom: null, relPrice: null, strength: S.own.toldBrand, via: b.name })),
      ];
      let best = 0;
      let alike = 0;
      let like: (typeof anchors)[number] | null = null;
      for (const a of anchors) {
        const raw = hotelSimilarity(me, a);
        const sv = raw * (a.strength ?? 1);
        if (sv > best) {
          best = sv;
          alike = raw;
          like = a;
        }
      }
      const similarValue = best >= S.own.similarFrom ? S.own.similar * clamp((best - S.own.similarFrom) / 0.4, 0, 1) : 0;
      if (groupLove > 0 && S.own.sameGroup * groupLove >= similarValue && groupBrand) {
        const b = brandById(groupBrand[0])!;
        const text = `Same group as ${t.lovedStay[b.id] ?? b.name}, which you loved`;
        parts.push({ label: text, value: S.own.sameGroup * groupLove, reason: text });
        own = true;
      } else if (like && similarValue > 0) {
        const text = t.toldBrands.some((id) => brandById(id)?.name === like.via) ? `Like ${like.via}, which you love` : `Similar to ${like.via}`;
        // Not `own`: being like a hotel you loved doesn't make a hotel we know nothing else about scorable.
        parts.push({ label: text, value: similarValue, reason: alike >= 0.6 && best >= 0.5 ? text : null, priority: 1.5 });
      }
    }
    // Very like a hotel you didn't enjoy.
    const poor = t.dislikedHotels.map((h) => ({ h, s: hotelSimilarity(me, h) })).sort((a, b) => b.s - a.s)[0];
    if (poor && poor.s >= 0.6) parts.push({ label: `Like ${poor.h.name}, which you didn't enjoy`, value: S.own.dislikedSimilar * poor.s, reason: `Like ${poor.h.name}, which you didn't enjoy`, against: true });
  }

  // 2. What you've told us about this hotel.
  if (t.notForMe.some((h) => hotelKey(h.name) === k)) {
    parts.push({ label: 'You said it’s not for you', value: S.feedback.notForMe, reason: 'You said it’s not for you', against: true });
    own = true;
  } else {
    const nfm = t.notForMe.map((h) => hotelSimilarity(me, h)).sort((a, b) => b - a)[0] ?? 0;
    if (nfm >= 0.7) parts.push({ label: 'Like one you said isn’t for you', value: S.feedback.notForMeSimilar * nfm });
  }
  if (t.saved.includes(k)) {
    parts.push({ label: 'You saved it', value: S.feedback.saved, reason: 'You saved it' });
    own = true;
  } else if (info.brand && (t.savedBrands[info.brand.id] ?? 0) > 0.3 && !(t.brands[info.brand.id] > 0.3)) parts.push({ label: `You saved a ${info.brand.name}`, value: S.feedback.savedBrand });

  // 3. Friends: one vote each, read against how they usually rate, trusted by how alike your tastes are.
  const votes = ctx.picks.filter((p) => p.kind === 'stay' && hotelKey(p.name) === k && (!p.slug || !c.slug || p.slug === c.slug));
  const f = friendsSay(votes, ctx.friends);
  if (f.value) parts.push({ label: f.reason ?? 'Friends', value: f.value, reason: f.reason, against: f.value < 0 });

  // 4. Your kind of holiday → the hotel's setting (gentler while we know little about you), and the hotel styles you told
  // us you like or that the hotels you loved have. Both say "your kind of hotel", so together they count once and a bit.
  const aff = tasteAffinity(ctx.tags, info.styles);
  const tripFit = aff.value ? { value: S.taste * aff.value * Math.max(0.5, ctx.confidence), text: aff.style ? `${STYLE_PHRASE[aff.style]}, your kind of trip` : 'Not much like your kind of trip', strong: aff.value >= 0.6 } : null;
  let styleFit: { value: number; text: string; strong: boolean } | null = null;
  const styleTop = Math.max(0, ...Object.values(t.styles).map((x) => x ?? 0));
  if (styleTop > 0 && info.styles.length) {
    let m = -1;
    let style: HotelStyle | null = null;
    for (const st of info.styles) {
      const v = clamp((t.styles[st] ?? 0) / styleTop, -1, 1);
      if (v > m) {
        m = v;
        style = st;
      }
    }
    const value = m >= 0.25 ? (S.styles.up * (m - 0.25)) / 0.75 : (S.styles.down * (0.25 - m)) / 1.25;
    styleFit = { value, text: m >= 0.25 && style ? `${STYLE_PHRASE[style]}, as you like` : 'Not the kind of hotel you usually go for', strong: m >= 0.7 || value <= -0.3 };
  }
  for (const [x, other] of [
    [tripFit, styleFit],
    [styleFit, tripFit],
  ] as const) {
    if (!x || !x.value) continue;
    // The smaller of two positives counts a third; anything against counts in full.
    const lead = !other || x.value <= 0 || other.value <= 0 || Math.abs(x.value) > Math.abs(other.value) || (Math.abs(x.value) === Math.abs(other.value) && x === tripFit);
    const value = lead ? x.value : x.value / 3;
    parts.push({ label: x.text, value, reason: x.strong && lead ? x.text : null, against: value < 0 });
  }
  // The class of hotel you go for.
  if (t.tier != null && info.tier != null) {
    const d = Math.abs(info.tier - t.tier);
    // A budget you told us already says the class you go for, so then this counts half.
    const value = clamp(S.tier.same - S.tier.perStep * d, S.tier.worst, S.tier.same) * (t.told && t.band ? 0.5 : 1);
    const text = value >= 0 ? 'The class of hotel you go for' : info.tier < t.tier ? 'Simpler than you usually go for' : 'Grander than you usually go for';
    parts.push({ label: text, value, reason: value <= -0.4 ? text : null, against: value < 0 });
  }

  // 5. Price, judged for the destination: your budget if you told us one, else how pricey your favourites were for where they were.
  const scale = priceScale(c.typical);
  if (t.told && t.band && c.priceFrom != null) {
    const [lo, hi] = [t.band[0] * scale, t.band[1] * scale];
    if (c.priceFrom > hi * 1.1) {
      // −1.0 at about 2.5× the top of your budget (for here), up to −1.6 for far beyond it.
      const over = S.price.overBudget * Math.min(S.price.overBudgetCap, Math.log(c.priceFrom / hi) / 0.9);
      parts.push({ label: 'Over your budget for here', value: over, reason: 'Over your budget for here', against: true });
    } else if (c.priceFrom >= lo * 0.8) {
      const lux = (info.tier ?? 0) >= 4;
      parts.push({ label: lux ? 'Luxury within your budget' : 'Within your budget', value: S.price.comfort + (lo === 0 ? S.price.value : 0), reason: lux || lo === 0 ? (lux ? 'Luxury within your budget' : 'Good value, within your budget') : null });
    }
  } else if (t.told && t.band && c.priceFrom == null && info.tier != null) {
    // No price yet: judge it on its class (a 5-star is rarely good value), at half strength.
    const guess = [0, 90, 150, 250, 450, 900][clamp(Math.round(info.tier), 1, 5)] * scale;
    if (guess > t.band[1] * scale * 1.1) parts.push({ label: 'Probably over your budget', value: 0.5 * S.price.overBudget * Math.min(1, Math.log(guess / (t.band[1] * scale)) / 0.9), reason: 'Probably over your budget', against: true });
  } else if (t.relLevel != null && rel != null) {
    const d = rel - t.relLevel;
    if (d > 0.35) parts.push({ label: 'Pricier than you usually go for', value: S.price.pricier * Math.min(1, (d - 0.35) / 0.9), reason: 'Pricier than you usually go for', against: true });
    else if (d >= -0.45) parts.push({ label: 'Your usual kind of price', value: S.price.comfort + (t.relLevel < -0.15 && rel < 0 ? S.price.value : 0), reason: t.relLevel < -0.15 && rel < -0.15 ? 'Good value for where it is' : null });
  }

  // 6. The kinds of stay you rate above your others (only relative: rating every hotel well says nothing about hotels).
  const kindName = c.kind ?? c.type;
  const rated = Object.entries(ctx.stayTypes);
  if (rated.length >= 2 && ctx.stayTypes[kindName] != null && kindName !== 'Other') {
    const mean = rated.reduce((a, [, v]) => a + v, 0) / rated.length;
    const rel2 = ctx.stayTypes[kindName] - mean;
    if (Math.abs(rel2) > 0.2) {
      const word = kindName === 'B&B' ? 'B&Bs' : kindName === 'Airbnb' ? 'Airbnbs' : `${kindName.toLowerCase()}s`;
      const text = rel2 > 0 ? `You rate ${word} above other stays` : `You rate ${word} below other stays`;
      parts.push({ label: text, value: S.kindOfStay * Math.tanh(rel2), reason: Math.abs(rel2) > 0.6 ? text : null, against: rel2 < 0 });
    }
  }

  // 7. Who you travel with.
  const main = (Object.entries(ctx.companions) as [Companions, number][]).sort((a, b) => b[1] - a[1])[0];
  if (main && main[1] >= 0.4) {
    const share = main[1];
    const has = (...xs: HotelStyle[]) => xs.some((x) => info.styles.includes(x));
    if (main[0] === 'family') {
      if (has('family', 'allinclusive')) parts.push({ label: 'Great with kids, like your family trips', value: S.company.family * share, reason: 'Great with kids, like your family trips' });
      else if (info.styles.length && !has('resort', 'villas')) parts.push({ label: 'Not really one for kids', value: S.company.notForKids * share });
    }
    if (main[0] === 'partner' && has('villas', 'boutique', 'wellness', 'design') && !has('family')) parts.push({ label: 'Good for couples, like your trips', value: S.company.couples * share, reason: 'Good for couples, like your trips' });
    if (main[0] === 'friends' && has('design', 'city')) parts.push({ label: 'Good with friends', value: S.company.friends * share });
  }

  const C = S.confidence;
  const facts = { tier: info.tier != null, price: c.priceFrom != null, styles: info.styles.length > 0, brand: !!info.brand };
  const confidence =
    C.base +
    (facts.tier ? C.tier : 0) +
    (facts.price ? C.price : 0) +
    (facts.styles ? C.styles : 0) +
    (facts.brand ? C.brand : 0) +
    C.you * (1 - Math.exp(-t.evidence / 2)) +
    C.friends * f.sureness +
    (own ? C.own : 0);
  return finish(start, parts, confidence, own || f.count > 0);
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
  const E = REC.eat;
  const k = plain(e.name);
  const text = `${e.name} ${e.text}`;
  const cuisines = cuisinesOf(text);
  const parts: Piece[] = [];
  const start = E.quality.base + (cuisines.includes('Fine dining') ? E.quality.fineDining : 0) + (e.priceLevel != null ? E.quality.perLevel * (e.priceLevel - 2) : 0);
  let own = false;

  // 1. Restaurants you loved (your trips' best restaurants), and kinds of food you loved.
  const loved = ctx.eats.loved;
  if (loved.some((l) => plain(l.name) === k)) {
    parts.push({ label: 'You loved it', value: E.sameEat, reason: 'You loved it' });
    own = true;
  } else if (cuisines.length) {
    let best: { name: string; share: number; cuisine: string } | null = null;
    for (const l of loved) {
      const theirs = cuisinesOf(`${l.name} ${l.text}`);
      const shared = cuisines.filter((c) => theirs.includes(c) && c !== 'Local');
      const share = shared.length / Math.max(1, Math.min(cuisines.length, theirs.length));
      if (shared.length && (!best || share > best.share)) best = { name: l.name, share, cuisine: shared[0] };
    }
    if (best) {
      const textR = `${best.cuisine}, like ${best.name}, which you loved`;
      parts.push({ label: textR, value: E.sameCuisine * best.share, reason: textR });
      own = true;
    }
  }
  if (ctx.eats.saved.includes(k)) {
    parts.push({ label: 'You saved it', value: E.saved, reason: 'You saved it' });
    own = true;
  }

  // 2. Friends.
  const votes = ctx.picks.filter((p) => p.kind === 'eat' && plain(p.name) === k && (!p.slug || !e.slug || p.slug === e.slug));
  const f = friendsSay(votes, ctx.friends);
  if (f.value) parts.push({ label: f.reason ?? 'Friends', value: f.value, reason: f.reason, against: f.value < 0 });

  // 3. How much food matters to you, and a setting that suits your kind of trip.
  const top = Math.max(0, ...Object.values(ctx.tags));
  if (top > 0) {
    const food = clamp((ctx.tags.food ?? 0) / top, 0, 1);
    parts.push({ label: food >= 0.6 ? 'Food is a big part of your trips' : 'Food isn’t the main thing on your trips', value: E.food * (food - 0.35) * Math.max(0.5, ctx.confidence), reason: food >= 0.7 ? 'Food is a big part of your trips' : null });
    const beachy = Math.max(ctx.tags.beach ?? 0, ctx.tags.island ?? 0, ctx.tags.coast ?? 0) / top;
    if (beachy >= 0.5 && SEA.test(plain(text))) parts.push({ label: 'By the sea, like the trips you love', value: E.vibe * beachy, reason: 'By the sea, like the trips you love' });
    const local = Math.max(ctx.tags.culture ?? 0, ctx.tags.slow ?? 0, ctx.tags.countryside ?? 0) / top;
    if (local >= 0.5 && cuisines.includes('Local')) parts.push({ label: 'Local and traditional', value: E.vibe * local, reason: 'Local and traditional, your kind of place' });
  }

  // 4. Price: against the restaurants you loved, else the class of hotel you go for.
  const levels = loved.map((l) => l.priceLevel).filter((x): x is number => x != null);
  const usual = levels.length ? levels.reduce((a, b) => a + b, 0) / levels.length : ctx.hotels.tier != null ? clamp(ctx.hotels.tier - 1.5, 1, 4) : null;
  if (usual != null && e.priceLevel != null) {
    const d = e.priceLevel - usual;
    if (d > 1) parts.push({ label: 'Pricier than you usually go for', value: E.pricier * Math.min(1, d - 1), reason: 'Pricier than you usually go for', against: true });
    else if (Math.abs(d) <= 0.75) parts.push({ label: 'Your usual kind of price', value: E.priceComfort });
  }

  const C = E.confidence;
  return finish(start, parts, C.base + C.you * ctx.confidence + C.friends * f.sureness + (own ? 0.2 : 0), own || f.count > 0);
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

