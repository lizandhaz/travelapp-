/**
 * Every weight the recommendation engine uses, in one place (owner, 4 Dec 2026: "all weights in one place").
 *
 * How a score is made (the same for places, stays, restaurants and things to do):
 *   score = curve(start + the points from each piece of evidence)
 *   - start: how good the thing is before anything about you (everyone's rating, the class of hotel, our own pick…),
 *     6.5–8.5 for places, a little narrower for hotels and restaurants.
 *   - points: you (your trips, saves, loved hotels, views), friends (only real people you follow, or the example
 *     friends until you follow someone), similar things you loved, your taste, and context (who you go with, where
 *     you live, when you travel). Each is signed: things against it take points away.
 *   - curve: fixed (never "the top 5% get 9.5"). Straight up to 8.6, then it levels off, so 9.5 means "you'll love
 *     this" and only a strong mix of evidence gets there; it softens at the bottom the same way.
 * Lists are ordered by score minus a little for being unsure (order.unsure × (1 − confidence)), then a variety pass.
 *
 * Bands, roughly: 9+ you'll love this (about 1 place in 20), 8–9 very good for you (about 1 in 4), 7–8 good,
 * 6–7 probably not your thing, under 6 not for you.
 *
 * Tuning: change numbers here, run `npm test` (tests/recEngine.test.mjs checks the owner's cases and the spread).
 */
export const REC = {
  /** The fixed curve from points to the score you see. */
  curve: { knee: 8.6, room: 1.35, max: 9.9, floor: 5.4, floorRoom: 1.6, min: 3 },
  /** Ordering: how many points being completely unsure costs in the order (not in the score shown). */
  order: { unsure: 0.6 },

  // -------------------------------------------------------------------------------------------------------------
  // Friends (shared by places, stays, restaurants and things to do)
  // -------------------------------------------------------------------------------------------------------------
  friends: {
    /** The most all friends together can add, and take away. */
    up: 1.4,
    down: 1.4,
    /** One friend who loved it, at ordinary trust. */
    perFriend: 0.65,
    /** No single friend gives more than this share of `up` (or of `down`). */
    maxShare: 0.5,
    /** Each further friend adds a little less. */
    more: [1, 0.6, 0.4, 0.3, 0.2],
    /** How much a friend's trust can range (taste like yours → more; opposite → less). */
    trust: { min: 0.4, max: 1.8, slope: 0.8 },
    /** "Your taste is similar" only when it's measured on at least this many things, and this alike (−1…1). */
    similar: { minMeasured: 3, alike: 0.35 },
    /** Someone with fewer than this many ratings counts at `newShare`. */
    newAccount: { trips: 3, newShare: 0.5 },
    /** A friend's score is read two ways: against a neutral 8 (most holidays are rated about 8), and against their own
     * average (the stronger signal: what stood out for them). */
    neutral: 8,
    mix: { absolute: 0.3, relative: 0.7 },
    /** How many ratings before we trust a friend's own average (shrinks towards neutral before that). */
    shrink: 3,
    /** "Would go back" adds this much liking. */
    back: 0.15,
    /** A recommendation without a score counts as this much liking (0–1). */
    noScore: 0.55,
  },

  // -------------------------------------------------------------------------------------------------------------
  // Places
  // -------------------------------------------------------------------------------------------------------------
  place: {
    /** Start: 7.2 for a place rated 8.6 by everyone, 0.8 a point either way, kept within 6.2–8.2. 6.9 when unrated. */
    quality: { mid: 7.2, centre: 8.6, slope: 0.8, min: 6.2, max: 8.2, unrated: 6.9 },
    /** A poor fit makes everyone else's rating say less (it slides towards an ordinary 7, up to 60%), and friends' raves
     * too (down to a quarter). */
    relevance: { ordinary: 7, floor: 0.4, friendsFloor: 0.25 },
    /** Your kind of holiday (fit, 0–1, already gentle while we know little): points at fit 1 and at fit 0. */
    you: { up: 2.0, down: 3.5 },
    /** Like a place you loved (or didn't): likeness × how much you loved it. */
    like: { up: 0.5, down: 0.8, min: 0.12 },
    /** Pages you keep looking at. */
    views: 0.5,
    /** On your lists. */
    saved: { wish: 0.35, list: 0.2 },
    /** Where you live: a short hop or a long way (much more for people whose trips are mostly 3 nights or fewer). */
    home: { base: 0.5, weekender: 2.0, km: 1500, neutral: 0.35 },
    /** At its best in the months you usually travel (needs a few trips). */
    season: { size: 0.3, minTrips: 3 },
    /** Confidence: how much each thing we know adds (0–1 in all). */
    confidence: { base: 0.25, you: 0.5, friends: 0.25, unrated: -0.2 },
  },

  // -------------------------------------------------------------------------------------------------------------
  // Hotels, villas, Airbnbs
  // -------------------------------------------------------------------------------------------------------------
  stay: {
    /** Start: from the class of hotel (1–5), how pricey it is for where it is, and how it got on our list. */
    quality: {
      byTier: [6.7, 6.95, 7.2, 7.5, 7.8], // class 1…5
      unknownTier: 7.0,
      relPrice: 0.2, // pricier than usual for its destination ≈ nicer (±1 → ±0.2)
      brand: 0.1, // a brand we know: a known standard
      source: { page: 0.15, catalog: 0.1, guide: 0.05, osm: 0 } as Record<string, number>,
      stars: 0.1, // per OpenStreetMap star away from 3 (a 5★ Iberostar Selection over a 4★ Iberostar Waves)
    },
    /** Hotels you loved or stayed at (strongest). */
    own: {
      sameHotel: 2.4, // you loved this very hotel
      sameBrand: 2.0, // the same brand anywhere (Four Seasons Orlando → Four Seasons Maldives)
      sameGroup: 0.8, // the same group (Ritz-Carlton → St. Regis)
      similar: 1.1, // like a hotel you loved: class, styles and how pricey for where it is
      similarFrom: 0.45, // similarity (0–1) where "like one you loved" starts counting
      toldBrand: 0.85, // a brand you told us you love counts a little less than a stay
      dislikedBrand: -1.5,
      dislikedSimilar: -0.8,
    },
    feedback: { saved: 0.8, savedBrand: 0.3, notForMe: -4, notForMeSimilar: -0.6 },
    /** Your kinds of holiday → hotel styles (beaches → resorts, cities → city and design hotels). */
    taste: 0.35,
    /** The hotel styles you told us or loved (boutique, all-inclusive…): at full match, and none in common. */
    styles: { up: 0.5, down: -0.4 },
    /** The class of hotel you go for: one class off is neutral, two or more counts against. */
    tier: { same: 0.2, perStep: 0.35, worst: -0.7 },
    /** Price, judged for the destination: a luxury budget in the Maldives isn't a luxury budget in Lisbon. */
    price: { comfort: 0.15, value: 0.1, pricier: -1.0, overBudget: -1.0, overBudgetCap: 1.6, globalTypical: 240, scale: 0.8, minScale: 0.6, maxScale: 2.5 },
    /** Who you travel with: family resorts for families, villas and boutique hotels for couples. */
    company: { family: 0.35, couples: 0.2, friends: 0.15, notForKids: -0.25 },
    /** The kinds of stay you rate above your others (villas over hotels…). Only relative, never a flat bonus. */
    kindOfStay: 0.35,
    confidence: { base: 0.15, tier: 0.15, price: 0.1, styles: 0.1, brand: 0.1, you: 0.3, friends: 0.2, own: 0.2 },
  },

  // -------------------------------------------------------------------------------------------------------------
  // Restaurants
  // -------------------------------------------------------------------------------------------------------------
  eat: {
    quality: { base: 7.0, fineDining: 0.25, perLevel: 0.08 },
    sameEat: 2.2,
    sameCuisine: 0.9,
    saved: 0.8,
    /** How much food matters on your trips. */
    food: 0.6,
    /** A setting that suits you (by the sea for beach lovers, local and traditional for culture lovers). */
    vibe: 0.3,
    priceComfort: 0.2,
    pricier: -0.6,
    confidence: { base: 0.3, you: 0.4, friends: 0.3 },
  },

  // -------------------------------------------------------------------------------------------------------------
  // Things to do
  // -------------------------------------------------------------------------------------------------------------
  item: {
    quality: { base: 7.0, place: 0.3, gem: 0.2 },
    /** How much this kind of thing stands out among your interests (top interest → up, none → down). */
    interest: { up: 1.0, down: -0.5, neutral: 0.35 },
    /** A friend recommended it without a score. */
    recommended: 0.45,
    confidence: { base: 0.3, you: 0.4, friends: 0.3 },
  },

  // -------------------------------------------------------------------------------------------------------------
  // Variety
  // -------------------------------------------------------------------------------------------------------------
  variety: {
    /** Hotels: same brand / same styles give way a little in the order (never in the score). */
    brand: 0.6,
    style: 0.25,
    cuisine: 0.3,
    depth: 10,
    maxDrop: 0.15,
    perChain: 2,
    /** Home's top picks: at most this many from one country, and of one main kind of holiday. */
    perCountry: 2,
    perKind: 3,
  },
} as const;

/** Points → the score you see (fixed; see REC.curve). */
export function curve(points: number): number {
  const C = REC.curve;
  let s = points;
  if (s > C.knee) s = C.knee + C.room * (1 - Math.exp(-(s - C.knee) / C.room));
  else if (s < C.floor) s = C.floor - C.floorRoom * (1 - Math.exp(-(C.floor - s) / C.floorRoom));
  return Math.max(C.min, Math.min(C.max, s));
}

/** The value to put things in order by: the unrounded score, less a little for being unsure. */
export function orderValue(raw: number, confidence = 1): number {
  return raw - REC.order.unsure * (1 - Math.max(0, Math.min(1, confidence)));
}
