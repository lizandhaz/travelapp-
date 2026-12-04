/**
 * Hotels in COVA's terms (owner, Nov 2026: "I love Ikos resorts, Four Seasons etc, something that's luxury but not too
 * expensive"). Each hotel gets a brand (when it has one), a class from 1 (simple) to 5 (ultra-luxury) and a few styles
 * (all-inclusive, beach resort, grand old hotel…). A person's hotel taste comes from the hotels they've rated and saved,
 * plus what they tell us on the "Hotels you love" page (brands, styles and a budget a night). lib/recommend.ts then
 * scores each hotel for them and says why ("Because you loved Four Seasons Orlando").
 * Pure functions, no app imports (tested in tests/hotels.test.mjs).
 */

export type HotelStyle = 'allinclusive' | 'resort' | 'family' | 'design' | 'heritage' | 'wellness' | 'boutique' | 'villas' | 'city';

export const STYLE_LABEL: Record<HotelStyle, string> = {
  allinclusive: 'All-inclusive',
  resort: 'Beach & pool resorts',
  villas: 'Villas & private pools',
  family: 'Great with kids',
  heritage: 'Grand old hotels',
  design: 'Design hotels',
  boutique: 'Small & boutique',
  wellness: 'Spa & wellness',
  city: 'City hotels',
};


export type Brand = { id: string; name: string; tier: number; styles: HotelStyle[]; re: RegExp; /** Offered on the "Hotels you love" page. */ pick?: boolean; /** The hotel group it belongs to (Marriott, Hilton…), for "same group" (owner, 1 Dec 2026). */ group?: string };

/** Well-known brands, matched on the hotel's name (lower case, no accents). The first match wins. */
export const BRANDS: Brand[] = [
  { id: 'ikos', name: 'Ikos', tier: 4, styles: ['allinclusive', 'resort', 'family'], re: /\bikos\b/, pick: true },
  { id: 'fourseasons', name: 'Four Seasons', tier: 5, styles: ['resort', 'city', 'family'], re: /four seasons|ocean club, a four/, pick: true },
  { id: 'aman', name: 'Aman', tier: 5, styles: ['wellness', 'boutique'], re: /\baman(\b|gani|galla|jena|dari|puri|kila|yara|wana|noi|zoe)/, pick: true },
  { id: 'oneandonly', name: 'One&Only', tier: 5, styles: ['resort', 'family', 'wellness'], re: /one ?& ?only|one and only/, pick: true },
  { id: 'sixsenses', name: 'Six Senses', tier: 5, styles: ['wellness', 'villas', 'resort'], re: /six senses/, pick: true, group: 'ihg' },
  { id: 'mandarin', name: 'Mandarin Oriental', tier: 5, styles: ['city', 'wellness', 'heritage'], re: /mandarin oriental/, pick: true },
  { id: 'rosewood', name: 'Rosewood', tier: 5, styles: ['city', 'resort', 'design'], re: /rosewood/, pick: true },
  { id: 'belmond', name: 'Belmond', tier: 4, styles: ['heritage', 'boutique'], re: /belmond/, pick: true, group: 'lvmh' },
  { id: 'ritzcarlton', name: 'Ritz-Carlton', tier: 4, styles: ['resort', 'city', 'family'], re: /ritz-carlton|ritz carlton/, pick: true, group: 'marriott' },
  { id: 'stregis', name: 'St. Regis', tier: 4, styles: ['resort', 'city'], re: /st\.? regis/, pick: true, group: 'marriott' },
  { id: 'jumeirah', name: 'Jumeirah', tier: 4, styles: ['resort', 'family'], re: /jumeirah/, pick: true },
  { id: 'roccoforte', name: 'Rocco Forte', tier: 4, styles: ['heritage', 'city'], re: /rocco forte|hotel de russie|verdura|villa igiea|the balmoral/, pick: true },
  { id: 'como', name: 'COMO', tier: 4, styles: ['wellness', 'boutique', 'resort'], re: /\bcomo (parrot|uma|shambhala|castello|the|metropolitan|cocoa|maalifushi|point)/, pick: true },
  { id: 'soneva', name: 'Soneva', tier: 5, styles: ['villas', 'wellness', 'resort'], re: /soneva/, pick: true },
  { id: 'domes', name: 'Domes', tier: 4, styles: ['design', 'resort'], re: /\bdomes\b/, pick: true },
  { id: 'grecotel', name: 'Grecotel', tier: 4, styles: ['resort', 'family'], re: /grecotel/, pick: true },
  { id: 'lux', name: 'LUX*', tier: 4, styles: ['resort', 'family'], re: /\blux\*/, pick: true },
  { id: 'raffles', name: 'Raffles', tier: 5, styles: ['heritage', 'city'], re: /raffles/, pick: true, group: 'accor' },
  { id: 'sohohouse', name: 'Soho House', tier: 3, styles: ['design', 'city'], re: /soho (house|farmhouse)|babington house|soho roman/, pick: true },
  { id: 'hoxton', name: 'The Hoxton', tier: 3, styles: ['design', 'city'], re: /\bhoxton\b/, pick: true },
  { id: 'chevalblanc', name: 'Cheval Blanc', tier: 5, styles: ['villas', 'design'], re: /cheval blanc/, group: 'lvmh' },
  { id: 'bulgari', name: 'Bulgari', tier: 5, styles: ['design', 'city'], re: /bulgari/, group: 'marriott' },
  { id: 'peninsula', name: 'The Peninsula', tier: 5, styles: ['heritage', 'city'], re: /the peninsula/ },
  { id: 'waldorf', name: 'Waldorf Astoria', tier: 4, styles: ['resort', 'city'], re: /waldorf astoria/, group: 'hilton' },
  { id: 'conrad', name: 'Conrad', tier: 4, styles: ['resort', 'villas'], re: /\bconrad\b/, group: 'hilton' },
  { id: 'fairmont', name: 'Fairmont', tier: 4, styles: ['heritage', 'city'], re: /fairmont/, group: 'accor' },
  { id: 'parkhyatt', name: 'Park Hyatt', tier: 4, styles: ['city', 'design'], re: /park hyatt/, group: 'hyatt' },
  { id: 'oberoi', name: 'Oberoi', tier: 5, styles: ['resort', 'heritage'], re: /oberoi/ },
  { id: 'anantara', name: 'Anantara', tier: 4, styles: ['resort', 'wellness'], re: /anantara/, group: 'minor' },
  { id: 'banyantree', name: 'Banyan Tree', tier: 4, styles: ['villas', 'wellness'], re: /banyan tree/, group: 'accor' },
  { id: 'shangrila', name: 'Shangri-La', tier: 4, styles: ['resort', 'family'], re: /shangri-la/ },
  { id: 'kempinski', name: 'Kempinski', tier: 4, styles: ['heritage', 'resort'], re: /kempinski/ },
  { id: 'nobu', name: 'Nobu', tier: 4, styles: ['design'], re: /\bnobu hotel/ },
  { id: 'whotels', name: 'W Hotels', tier: 4, styles: ['design', 'city'], re: /^w [a-z]/, group: 'marriott' },
  { id: 'intercontinental', name: 'InterContinental', tier: 4, styles: ['city', 'resort'], re: /intercontinental/, group: 'ihg' },
  { id: 'hoshinoya', name: 'Hoshinoya', tier: 5, styles: ['boutique', 'wellness'], re: /hoshinoya/ },
  { id: 'pestana', name: 'Pestana', tier: 3, styles: ['resort', 'heritage'], re: /pestana/ },
  { id: 'lopesan', name: 'Lopesan', tier: 3, styles: ['resort', 'family'], re: /lopesan/ },
  { id: 'melia', name: 'Meliá', tier: 3, styles: ['resort', 'family'], re: /melia\b/ },
  { id: 'iberostar', name: 'Iberostar', tier: 3, styles: ['resort', 'family', 'allinclusive'], re: /iberostar/ },
  { id: 'roommate', name: 'Room Mate', tier: 2, styles: ['design', 'city'], re: /room mate/ },
  { id: '25hours', name: '25hours', tier: 3, styles: ['design', 'city'], re: /25hours/, group: 'accor' },
  { id: 'mamashelter', name: 'Mama Shelter', tier: 2, styles: ['design', 'city'], re: /mama shelter/, group: 'accor' },
  { id: 'acehotel', name: 'Ace Hotel', tier: 3, styles: ['design', 'city'], re: /\bace hotel/ },
  { id: 'novotel', name: 'Novotel', tier: 2, styles: ['city', 'family'], re: /novotel/, group: 'accor' },
  { id: 'rove', name: 'Rove', tier: 2, styles: ['design', 'city'], re: /^rove\b/ },
];

/** Brands offered on the "Hotels you love" page, in that order. */
export const PICK_BRANDS = BRANDS.filter((b) => b.pick);

/**
 * Hotels without a brand that we know a bit more about than their price says (the sample places' stays and well-known
 * resorts). Class and styles only: no made-up review scores for real hotels.
 */
const KNOWN: Record<string, { tier: number; styles: HotelStyle[] }> = {
  'blue palace elounda': { tier: 4, styles: ['resort', 'villas'] },
  'daios cove': { tier: 4, styles: ['resort', 'villas', 'family'] },
  'casa delfino': { tier: 3, styles: ['boutique', 'heritage'] },
  'elounda beach hotel & villas': { tier: 4, styles: ['resort', 'villas'] },
  'minos beach art hotel': { tier: 4, styles: ['design', 'resort'] },
  'abaton island resort': { tier: 4, styles: ['resort', 'villas'] },
  'st. nicolas bay': { tier: 4, styles: ['resort', 'villas', 'family'] },
  'elounda mare hotel': { tier: 4, styles: ['resort', 'villas'] },
  'cap rocat': { tier: 5, styles: ['boutique', 'heritage'] },
  'marbella club hotel': { tier: 4, styles: ['resort', 'heritage', 'family'] },
  'puente romano beach resort': { tier: 4, styles: ['resort', 'family'] },
  'finca cortesin': { tier: 5, styles: ['resort', 'design'] },
  'bahia del duque': { tier: 4, styles: ['resort', 'family'] },
  'vila vita parc': { tier: 4, styles: ['resort', 'family'] },
  'pine cliffs': { tier: 4, styles: ['resort', 'family'] },
  'anassa': { tier: 4, styles: ['resort', 'family', 'wellness'] },
  'almyra': { tier: 3, styles: ['design', 'family', 'resort'] },
  'hotel arts barcelona': { tier: 4, styles: ['city', 'design'] },
  'le sirenuse': { tier: 5, styles: ['boutique', 'heritage'] },
  'il sereno': { tier: 5, styles: ['design', 'boutique'] },
  'borgo egnazia': { tier: 4, styles: ['resort', 'family', 'wellness'] },
  'castello di casole': { tier: 4, styles: ['heritage', 'villas'] },
  'hotel cala di volpe': { tier: 5, styles: ['resort', 'heritage'] },
  'hotel du cap-eden-roc': { tier: 5, styles: ['heritage', 'resort'] },
  'hotel negresco': { tier: 4, styles: ['heritage', 'city'] },
  'hotel grande bretagne': { tier: 4, styles: ['heritage', 'city'] },
  'hotel danieli': { tier: 4, styles: ['heritage', 'city'] },
  'reid\'s palace': { tier: 4, styles: ['heritage', 'resort'] },
  'the victoria falls hotel': { tier: 4, styles: ['heritage'] },
  'gili lankanfushi': { tier: 5, styles: ['villas', 'wellness'] },
  'joali': { tier: 5, styles: ['villas', 'design'] },
  'kuramathi island': { tier: 3, styles: ['resort', 'family'] },
  'the omnia': { tier: 4, styles: ['design', 'boutique'] },
  'hotel de paris monte-carlo': { tier: 5, styles: ['heritage', 'city'] },
  'canaves oia': { tier: 4, styles: ['boutique', 'villas'] },
  'cavo tagoo': { tier: 4, styles: ['design', 'boutique'] },
  'porto zante villas': { tier: 5, styles: ['villas'] },
  'princesa yaiza suite hotel resort': { tier: 3, styles: ['resort', 'family'] },
};

/** Lower case, no accents or curly quotes, single spaces. */
export function hotelKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function brandOf(name: string): Brand | null {
  const k = hotelKey(name);
  return BRANDS.find((b) => b.re.test(k)) ?? null;
}

/** A class from the price a night, when we know nothing else. */
function tierFromPrice(p: number): number {
  return p < 110 ? 1 : p < 190 ? 2 : p < 330 ? 3 : p < 800 ? 4 : 5;
}

export type HotelInput = {
  name: string;
  type?: string;
  priceFrom?: number | null;
  city?: boolean;
  /** Styles and class when we already know them (the catalogue in lib/stayCatalog.ts). */
  styles?: HotelStyle[];
  tier?: number | null;
};
export type HotelInfo = { brand: Brand | null; tier: number | null; styles: HotelStyle[] };

/** What we can tell about one hotel: its brand, class and styles. */
export function hotelInfo({ name, type = 'Hotel', priceFrom = null, city = false, styles: givenStyles, tier: givenTier }: HotelInput): HotelInfo {
  const k = hotelKey(name);
  const brand = brandOf(name);
  const known = givenStyles?.length ? { tier: givenTier ?? KNOWN[k]?.tier ?? (priceFrom != null ? tierFromPrice(priceFrom) : 3), styles: givenStyles } : KNOWN[k];
  const home = /airbnb|apartment/i.test(type);
  const styles = new Set<HotelStyle>(brand?.styles ?? known?.styles ?? []);
  if (!brand && !known) {
    if (/villa/i.test(type) || /\bvillas?\b/.test(k)) styles.add('villas');
    if (/b&b|riad|ryokan|inn/i.test(type) || /\b(suites|boutique|house|rooms|relais|townhouse)\b/.test(k)) styles.add('boutique');
    if (/\b(resort|beach|bay|cove|club)\b/.test(k) && !city) styles.add('resort');
    if (/\b(palace|palacio|palazzo|grand|castle|castello|schloss|chateau)\b/.test(k)) styles.add('heritage');
    if (/\b(spa|wellness|thalasso)\b/.test(k)) styles.add('wellness');
    if (city && !home) styles.add('city');
  }
  let tier = brand?.tier ?? known?.tier ?? givenTier ?? (priceFrom != null ? tierFromPrice(priceFrom) : null);
  // Someone's flat or a B&B isn't a luxury hotel, whatever it costs.
  if (tier != null && !brand && !known && (home || /b&b/i.test(type))) tier = Math.min(tier, 3);
  return { brand, tier, styles: [...styles] };
}

// ---------------------------------------------------------------------------
// Your hotel taste
// ---------------------------------------------------------------------------

export type HotelBudget = 'value' | 'mid' | 'luxe' | 'splurge';

/** Budgets a night on the "Hotels you love" page. */
export const BUDGETS: Record<HotelBudget, { label: string; sub: string; band: [number, number]; tier: number }> = {
  value: { label: 'Good value', sub: 'Under £150 a night', band: [0, 150], tier: 2 },
  mid: { label: 'Comfortable', sub: '£150 to £300 a night', band: [150, 300], tier: 3 },
  luxe: { label: 'Luxury, sensibly priced', sub: '£300 to £600 a night', band: [300, 600], tier: 4 },
  splurge: { label: 'Money no object', sub: '£600 a night and up', band: [600, Infinity], tier: 5 },
};

/** What you told us on the "Hotels you love" page. */
export type HotelPrefs = { brands: string[]; styles: HotelStyle[]; budget: HotelBudget | null };
export const EMPTY_HOTEL_PREFS: HotelPrefs = { brands: [], styles: [], budget: null };

/** A hotel you've rated (weight −1 to +1 from your score) or saved (weight about 0.6). */
export type HotelEvent = HotelInput & {
  weight: number;
  /** A hotel you marked as loved ("Hotels you love"). */
  loved?: boolean;
  /** Saved to a board (not stayed). */
  saved?: boolean;
  /** You said "Not for me". */
  notForMe?: boolean;
  /** How pricey it is for its own destination: log(price ÷ that place's typical price). 0 = typical, +0.7 ≈ double. */
  relPrice?: number | null;
  /** Your score for it, when you rated it on a trip. */
  score?: number | null;
};

/** A hotel you loved (marked, or rated 9+), for "Like Ikos Kissamos, which you love". */
export type LovedHotel = { name: string; tier: number | null; styles: HotelStyle[]; priceFrom: number | null; /** See HotelEvent.relPrice. */ relPrice?: number | null; /** How much: 0–1. */ strength?: number; brand?: string | null };

export type HotelTaste = {
  /** How much you like each brand (by id): about +1.5 when you say you love it. */
  brands: Record<string, number>;
  /** A rated hotel of each brand you loved, for reasons ("Like your stay at Ikos Dassia"). */
  lovedStay: Record<string, string>;
  /** Brands you picked yourself. */
  toldBrands: string[];
  /** Hotels you loved (marked, or rated highly). */
  lovedHotels: LovedHotel[];
  /** The class you go for (1–5), or null. */
  tier: number | null;
  styles: Partial<Record<HotelStyle, number>>;
  /** Your budget a night [from, to], or null when we can't tell. */
  band: [number, number] | null;
  /** True when you've told us anything on the "Hotels you love" page. */
  told: boolean;
  /** Hotels you didn't enjoy (rated low). */
  dislikedHotels: LovedHotel[];
  /** Hotels you saved to a board, and ones you said aren't for you (hotelKey). */
  saved: string[];
  /** Brands of hotels you saved (lighter than stays you loved). */
  savedBrands: Record<string, number>;
  notForMe: LovedHotel[];
  /** How pricey the hotels you liked were for their destinations (mean HotelEvent.relPrice), or null. */
  relLevel: number | null;
  /** How much we have to go on (0 = nothing). */
  evidence: number;
};

export const EMPTY_HOTEL_TASTE: HotelTaste = { brands: {}, lovedStay: {}, toldBrands: [], lovedHotels: [], tier: null, styles: {}, band: null, told: false, evidence: 0, dislikedHotels: [], saved: [], savedBrands: {}, notForMe: [], relLevel: null };

export function buildHotelTaste(events: HotelEvent[], prefs: HotelPrefs | null = null): HotelTaste {
  const brands: Record<string, number> = {};
  const lovedStay: Record<string, string> = {};
  const styles: Partial<Record<HotelStyle, number>> = {};
  let tierSum = 0;
  let tierW = 0;
  let logPrice = 0;
  let priceW = 0;
  let evidence = 0;
  const loved = new Map<string, number>();
  const savedBrands: Record<string, number> = {};
  const lovedHotels: LovedHotel[] = [];
  const dislikedHotels: LovedHotel[] = [];
  const notForMe: LovedHotel[] = [];
  const saved: string[] = [];
  let relSum = 0;
  let relW = 0;

  for (const e of events) {
    const info = hotelInfo(e);
    const one: LovedHotel = { name: e.name, tier: info.tier, styles: info.styles, priceFrom: e.priceFrom ?? null, relPrice: e.relPrice ?? null, strength: Math.min(1, Math.abs(e.weight)), brand: info.brand?.id ?? null };
    if (e.notForMe) {
      if (!notForMe.some((h) => hotelKey(h.name) === hotelKey(e.name))) notForMe.push(one);
      if (info.brand) brands[info.brand.id] = (brands[info.brand.id] ?? 0) - 0.3;
      evidence += 0.5;
      continue;
    }
    evidence += Math.abs(e.weight);
    if (e.saved && !saved.includes(hotelKey(e.name))) saved.push(hotelKey(e.name));
    // Loved: marked as loved, or rated 9 or more (rated or loved, not just saved).
    const lovedIt = e.loved || (!e.saved && e.weight >= 0.8);
    const existing = lovedHotels.find((h) => hotelKey(h.name) === hotelKey(e.name));
    if (lovedIt && !existing) lovedHotels.push({ ...one, strength: 1 });
    else if (lovedIt && existing) existing.strength = 1;
    if (!e.saved && e.weight <= -0.3 && !dislikedHotels.some((h) => hotelKey(h.name) === hotelKey(e.name))) dislikedHotels.push(one);
    if (e.weight > 0 && e.relPrice != null) {
      relSum += e.weight * e.relPrice;
      relW += e.weight;
    }
    if (info.brand && e.saved) savedBrands[info.brand.id] = (savedBrands[info.brand.id] ?? 0) + e.weight;
    else if (info.brand) {
      brands[info.brand.id] = (brands[info.brand.id] ?? 0) + e.weight;
      if (e.weight > (loved.get(info.brand.id) ?? 0.3)) {
        loved.set(info.brand.id, e.weight);
        lovedStay[info.brand.id] = e.name;
      }
    }
    for (const s of info.styles) styles[s] = (styles[s] ?? 0) + 0.6 * e.weight;
    if (e.weight > 0 && info.tier != null) {
      tierSum += e.weight * info.tier;
      tierW += e.weight;
    }
    if (e.weight > 0 && e.priceFrom != null) {
      logPrice += e.weight * Math.log(e.priceFrom);
      priceW += e.weight;
    }
  }

  const p = prefs ?? EMPTY_HOTEL_PREFS;
  const toldBrands = p.brands.filter((id) => BRANDS.some((b) => b.id === id));
  for (const id of toldBrands) {
    const b = BRANDS.find((x) => x.id === id)!;
    brands[id] = (brands[id] ?? 0) + 1.5;
    for (const s of b.styles) styles[s] = (styles[s] ?? 0) + 0.4;
    tierSum += b.tier;
    tierW += 1;
  }
  for (const s of p.styles) styles[s] = (styles[s] ?? 0) + 1;
  const budget = p.budget ? BUDGETS[p.budget] : null;
  if (budget) {
    // Your budget says a lot about the class you go for.
    tierSum += 2 * budget.tier;
    tierW += 2;
  }
  // Without a budget, a band around what you've paid for hotels you loved.
  const usual = priceW > 0 ? Math.exp(logPrice / priceW) : null;
  const band: [number, number] | null = budget ? budget.band : usual != null ? [Math.round(usual / 1.6), Math.round(usual * 1.4)] : null;
  const told = toldBrands.length > 0 || p.styles.length > 0 || !!budget;
  return {
    brands,
    lovedStay,
    toldBrands,
    lovedHotels,
    tier: tierW > 0 ? tierSum / tierW : null,
    styles,
    band,
    told,
    evidence: evidence + (told ? 2 : 0),
    dislikedHotels,
    saved,
    savedBrands,
    notForMe,
    relLevel: relW > 0 ? relSum / relW : null,
  };
}

export const brandById = (id: string) => BRANDS.find((b) => b.id === id) ?? null;

/** How alike two sets of styles are (0–1). */
export function styleOverlap(a: HotelStyle[], b: HotelStyle[]): number {
  if (!a.length || !b.length) return 0;
  const shared = a.filter((s) => b.includes(s)).length;
  return shared / new Set([...a, ...b]).size;
}

/** How a price sits against your budget: 1 inside it, falling fast above it, gently below it. */
export function budgetFit(price: number, [lo, hi]: [number, number]): number {
  if (price > hi) return Math.exp(-((Math.log(price / hi) / 0.4) ** 2));
  if (price < lo) return 0.45 + 0.4 * Math.exp(-((Math.log(lo / price) / 0.6) ** 2));
  return 1;
}
