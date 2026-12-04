import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { useAuth } from './auth';
import { fetchBoards, placesOn } from './boards';
import { countryOf } from './knownPlaces';
import { buildProfile, itemScore, tagRarity, scorePlace, topTastes, type FriendRating, type PlaceResult, type Profile, type Signal } from './match';
import { recContext, scoreEat, scoreStay, type FriendPick, type RecContext, type Verdict } from './recommend';
import { eatText, picksFromTrip, relPriceOf, sampleFriendPicks, stayCandidate } from './recData';
import { getNotForMe } from './notForMe';
import { fetchFriendsTrips } from './friendsFeed';
import { fetchFollows } from './friends';
import { getDeparturePreference } from './departurePreference';
import { featuresForPlace, featuresForSlug, sampleFriendRatings, tagsForListName, tasteItemInfo } from './placeFeatures';
import { getHotelPrefs } from './hotelPrefs';
import { getLovedHotels, type LovedHotel } from './lovedHotels';
import { EMPTY_HOTEL_PREFS, type HotelPrefs, type HotelStyle } from './hotels';
import { placeDetails } from './placeDetails';
import { places } from './sample';
import { onTasteChanged } from './tasteEvents';
import { getStartTaste } from './startTaste';
import { fetchMyTrips, type Place } from './trips';
import { fetchPlaceViews } from './views';
import { DEFAULT_MATCH_SETTINGS, getMatchSettings, type MatchSettings } from './matchSettings';

/**
 * Your taste, for the whole app: built from your trips and saved places (and friends'
 * ratings), and rebuilt whenever one of those changes. Screens use useTaste() to get
 * your personal score out of 10 for any place (the app shows scores only, no % match).
 * The maths is in lib/match.ts.
 */

type TasteValue = {
  /** False until your trips and lists have loaded (numbers are neutral until then). */
  ready: boolean;
  profile: Profile;
  /** Whether friends' ratings are used (Settings → Your scores). */
  usingFriends: boolean;
  /** Your score and reasons for a sample place page. */
  forSlug: (slug: string) => PlaceResult | null;
  /** The same for any place by name. */
  forPlace: (place: Place) => PlaceResult;
  /** Your score out of 10 for a stay on a place page (`slug` = the place it's in). */
  stayScoreFor: (stay: StayLike, slug?: string) => number;
  /** The main reason for a stay's score ("Because you loved Four Seasons Orlando"), and whether it counts against it. */
  stayWhy: (stay: StayLike, slug?: string) => { reason: string | null; against: boolean };
  /** The whole verdict for a stay: score, unrounded value for the order, reason and what moved it (lib/recommend.ts). */
  stayVerdict: (stay: StayLike, slug?: string) => Verdict;
  /** The same for a restaurant on a place page. */
  eatVerdict: (eat: { name: string; what: string | null; priceLevel: number | null }, slug?: string) => Verdict;
  /** True once we know anything about the hotels you like (rated or saved hotels, or the "Hotels you love" page). */
  knowsHotels: boolean;
  /** What you told us on the "Hotels you love" page. */
  hotelPrefs: HotelPrefs;
  /** Hotels you've marked as loved (newest first). */
  lovedHotels: LovedHotel[];
  /** Your score and a friends' line for a "Made for your taste" item, judged on the item itself. */
  forItem: (item: { slug: string; kind: string; name: string; friends: string }) => { score: number; note: string };
  /** The holiday types you like most. */
  tastes: string[];
  /** Is this sample place on one of your lists? */
  isSaved: (slug: string) => boolean;
};

const EMPTY = buildProfile([]);

// How telling each holiday type is, from every sample place (worked out once).
let rarityCache: ReturnType<typeof tagRarity> | null = null;
const rarity = () => (rarityCache ??= tagRarity(places.map((p) => featuresForSlug(p.slug)?.tags ?? {})));

// Results for each place, remembered per taste profile. Kept outside the component and keyed
// by the profile itself, so a new profile (after a trip or a save) can never reuse old results.
const resultsByProfile = new WeakMap<Profile, Map<string, PlaceResult | null>>();
function resultsFor(profile: Profile) {
  let m = resultsByProfile.get(profile);
  if (!m) resultsByProfile.set(profile, (m = new Map()));
  return m;
}
const Ctx = createContext<TasteValue | null>(null);

/** Your trips and saved places as signals for the engine, leaving out anything switched off in Settings. */
async function loadSignals(userId: string): Promise<{ signals: Signal[]; settings: MatchSettings; hotelPrefs: HotelPrefs; lovedHotels: LovedHotel[]; eats: RecContext['eats']; friends: { picks: FriendPick[]; ratings: FriendRating[]; examples: boolean } }> {
  const settings = await getMatchSettings();
  const [trips, boards, views, departure] = await Promise.all([
    settings.trips ? fetchMyTrips() : [],
    settings.saves ? fetchBoards().catch(() => []) : [],
    fetchPlaceViews().catch(() => []),
    getDeparturePreference(userId).catch(() => null),
  ]);
  const next: Signal[] = [];
  // Where you travel from (Settings → Trips near you): a short hop counts for more, a long way less.
  if (departure) next.push({ kind: 'home', pos: departure.city.point, name: departure.city.name });
  const lovedEats: RecContext['eats']['loved'] = [];
  const savedEats: string[] = [];
  for (const t of trips) {
    t.stops.forEach((s, i) =>
      next.push({
        kind: 'trip',
        place: featuresForPlace({ name: s.name, country: countryOf(s) }),
        score: t.score,
        month: t.month,
        nights: s.nights,
        // Company and stay belong to the trip, so count them once (on the main place).
        // A work trip says nothing about who you like to holiday with.
        companions: i === 0 && t.companions !== 'work' ? t.companions : null,
        stay: i === 0 && t.stay && t.stay.score != null ? { type: t.stay.type, score: t.stay.score } : null,
        extraStop: i > 0,
        back: t.wouldReturn,
      }),
    );
    // The hotel itself (its brand, class and price) for your hotel taste: a 10 → +1, 6.5 → 0, 3.5 → −1. A stay you didn't
    // score still counts (owner, 1 Dec 2026): from the trip's score, and "would stay again" (a loved trip + yes = loved).
    if (t.stay?.name) {
      const stayWeight =
        t.stay.score != null
          ? Math.max(-1, Math.min(1, (t.stay.score - 6.5) / 3))
          : t.stay.wouldReturn === false
            ? -0.5
            : t.stay.wouldReturn && t.score >= 8.5
              ? 0.85
              : t.score >= 8.5
                ? 0.5
                : t.score >= 7
                  ? 0.2
                  : t.score < 6
                    ? -0.3
                    : 0;
      const { relPrice, known } = relPriceOf(t.stay.name);
      if (stayWeight)
        next.push({
          kind: 'hotel',
          name: t.stay.name,
          type: t.stay.type,
          priceFrom: known?.priceFrom ?? null,
          city: known ? known.city : !!t.stops[0] && (featuresForPlace({ name: t.stops[0].name, country: countryOf(t.stops[0]) }).tags.city ?? 0) >= 0.5,
          styles: known?.styles,
          tier: known?.tier,
          relPrice,
          score: t.stay.score,
          weight: stayWeight,
        });
    }
    // The restaurants you listed as your best on a trip you enjoyed.
    if (t.score >= 8) for (const name of t.restaurants) lovedEats.push({ name, ...eatText(name) });
  }
  for (const b of boards) {
    // Places only: hotels, restaurants and so on saved under a place don't count as places to go.
    for (const item of placesOn(b.items)) {
      const place = item.slug ? (featuresForSlug(item.slug) ?? featuresForPlace(item)) : featuresForPlace({ name: item.name, country: countryOf(item) });
      next.push({ kind: 'save', place, wish: b.kind === 'wish', savedAt: item.createdAt });
    }
    // Hotels saved under a place: a lighter "like" for your hotel taste. Restaurants saved: for restaurant picks.
    for (const item of b.items) {
      if (item.kind === 'eat') savedEats.push(item.name.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim());
      if (item.kind !== 'stay') continue;
      const { relPrice, known } = relPriceOf(item.name, item.parentSlug);
      next.push({ kind: 'hotel', name: item.name, type: known?.type ?? 'Hotel', priceFrom: known?.priceFrom ?? null, city: known?.city ?? false, styles: known?.styles, tier: known?.tier, relPrice, weight: b.kind === 'wish' ? 0.6 : 0.5, saved: true });
    }
    // A list's name can say what it's for ("Ski trips").
    const hint = b.kind === 'list' ? tagsForListName(b.name) : {};
    if (Object.keys(hint).length) next.push({ kind: 'interest', tags: hint, label: b.name });
  }
  // What you told us in first-time setup (app/setup.tsx): the holidays you love, and places you've been.
  const start = await getStartTaste();
  if (start.types.length) next.push({ kind: 'interest', tags: Object.fromEntries(start.types.map((t) => [t, 1])), label: 'The holidays you love' });
  const aYearAgo = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 7);
  start.been.forEach((slug, i) => {
    const place = featuresForSlug(slug);
    if (place) next.push({ kind: 'trip', place, score: 8.5, month: aYearAgo, nights: null, companions: i === 0 ? start.who : null, told: true });
  });
  // The "Hotels you love" page (app/hotels.tsx). A luxury budget also says something about the places you go for.
  const hotelPrefs = await getHotelPrefs();
  if (hotelPrefs.brands.length || hotelPrefs.styles.length || hotelPrefs.budget) {
    next.push({ kind: 'hotelPrefs', prefs: hotelPrefs });
    if (hotelPrefs.budget === 'luxe' || hotelPrefs.budget === 'splurge') next.push({ kind: 'interest', tags: { luxury: hotelPrefs.budget === 'splurge' ? 0.8 : 0.5 }, label: 'Hotels you love' });
  }
  // Hotels you marked as loved: as strong as a 10 out of 10 stay.
  const lovedHotels = await getLovedHotels();
  for (const h of lovedHotels) {
    const { relPrice, known } = relPriceOf(h.name, h.slug);
    next.push({ kind: 'hotel', name: h.name, type: known?.type ?? 'Hotel', priceFrom: known?.priceFrom ?? null, city: known?.city ?? false, styles: known?.styles, tier: known?.tier, relPrice, weight: 1, loved: true });
  }
  // Hotels you said aren't for you (a hotel's page).
  for (const h of await getNotForMe()) {
    const { relPrice, known } = relPriceOf(h.name, h.slug);
    next.push({ kind: 'hotel', name: h.name, type: known?.type ?? 'Hotel', priceFrom: known?.priceFrom ?? null, styles: known?.styles, tier: known?.tier, relPrice, weight: 0, notForMe: true });
  }
  // Friends (when friends' scores are on): real friends' trips you're allowed to see. The example friends only count until
  // you follow someone real (owner, 4 Dec 2026), and any reason naming one says "(example)".
  const picks: FriendPick[] = [];
  const ratings: FriendRating[] = [];
  let examples = false;
  if (settings.friends) {
    const [real, follows] = await Promise.all([fetchFriendsTrips(60).catch(() => []), fetchFollows().catch(() => null)]);
    examples = !follows || follows.following.length === 0;
    if (examples) {
      picks.push(...sampleFriendPicks());
      ratings.push(...sampleFriendRatings());
    }
    for (const t of real) {
      picks.push(...picksFromTrip(t));
      const f = t.slug ? featuresForSlug(t.slug) : featuresForPlace({ name: t.place, country: t.country });
      if (f) ratings.push({ friend: t.who, placeKey: f.key, score: t.score, tags: f.tags });
    }
  }
  // Views come after saves, so a view of somewhere already saved counts for little.
  for (const v of views) {
    const place = featuresForSlug(v.slug) ?? featuresForPlace({ name: v.name, country: v.country });
    next.push({ kind: 'view', place, views: v.views, seconds: v.seconds, lastViewed: v.lastViewed });
  }
  return { signals: next, settings, hotelPrefs, lovedHotels, eats: { loved: lovedEats, saved: savedEats }, friends: { picks, ratings, examples } };
}

/** A stay on a place page (lib/placeStays.ts). */
type StayLike = { name: string; type: string; sub: string | null; score: number | null; styles?: HotelStyle[]; tier?: number | null; source?: 'page' | 'catalog' | 'guide' | 'osm'; stars?: number | null };

export function TasteProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const [loaded, setLoaded] = useState<{ user: string; signals: Signal[]; settings: MatchSettings; hotelPrefs: HotelPrefs; lovedHotels: LovedHotel[]; eats: RecContext['eats']; friends: { picks: FriendPick[]; ratings: FriendRating[]; examples: boolean } } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const refresh = () =>
      loadSignals(userId)
        .then((l) => active && setLoaded({ user: userId, ...l }))
        .catch(() => {}); // keep what we had; numbers stay as they were
    refresh();
    const stop = onTasteChanged(refresh);
    return () => {
      active = false;
      stop();
    };
  }, [userId]);

  // Only use signals that belong to whoever is signed in now.
  const signals = loaded && loaded.user === userId ? loaded.signals : null;
  const usingFriends = (loaded && loaded.user === userId ? loaded.settings : DEFAULT_MATCH_SETTINGS).friends;
  const hotelPrefs = loaded && loaded.user === userId ? loaded.hotelPrefs : EMPTY_HOTEL_PREFS;
  const lovedHotels = useMemo(() => (loaded && loaded.user === userId ? loaded.lovedHotels : []), [loaded, userId]);
  // Friends' ratings only count when "Use my friends' scores" is on (loadSignals leaves them out otherwise). Before
  // anything has loaded, the example friends.
  const mine = loaded && loaded.user === userId ? loaded : null;
  const friends: FriendRating[] = useMemo(() => (!usingFriends ? [] : mine ? mine.friends.ratings : sampleFriendRatings()), [usingFriends, mine]);
  const profile = useMemo(() => (signals ? buildProfile(signals, friends, new Date(), rarity()) : EMPTY), [signals, friends]);
  // Hotels and restaurants (lib/recommend.ts): your loved stays and restaurants, and friends' picks weighted by how alike your tastes are.
  const rec = useMemo(
    () => recContext(profile, { picks: !usingFriends ? [] : mine ? mine.friends.picks : sampleFriendPicks(), friendRatings: friends, eats: mine?.eats ?? { loved: [], saved: [] } }),
    [profile, usingFriends, mine, friends],
  );

  const value = useMemo<TasteValue>(() => {
    const cache = resultsFor(profile);
    return {
      ready: signals != null,
      profile,
      usingFriends,
      forSlug: (slug) => {
        if (!cache.has(slug)) {
          const f = featuresForSlug(slug);
          cache.set(slug, f ? scorePlace(profile, f, friends) : null);
        }
        return cache.get(slug)!;
      },
      forPlace: (place) => scorePlace(profile, featuresForPlace(place), friends),
      stayScoreFor: (stay, slug) => scoreStay(rec, stayCandidate(stay, slug ?? null)).score,
      stayWhy: (stay, slug) => {
        const v = scoreStay(rec, stayCandidate(stay, slug ?? null));
        return { reason: v.reason, against: v.against };
      },
      stayVerdict: (stay, slug) => scoreStay(rec, stayCandidate(stay, slug ?? null)),
      eatVerdict: (eat, slug) => scoreEat(rec, { name: eat.name, text: eat.what ?? '', priceLevel: eat.priceLevel, slug: slug ?? null }),
      knowsHotels: profile.hotels.evidence > 0,
      hotelPrefs,
      lovedHotels,
      forItem: (item) => {
        const raw = tasteItemInfo(item);
        // With friends' scores switched off, judge it on your taste alone.
        const info = usingFriends ? raw : { ...raw, friendScore: null, friendRecommended: false, note: 'Judged on your taste' };
        const eat = !info.stay && item.kind === 'Eat' ? placeDetails[item.slug]?.eats.find((e) => e.name === item.name) : null;
        const v = info.stay ? scoreStay(rec, stayCandidate({ ...info.stay, source: 'page' }, item.slug)) : eat ? scoreEat(rec, { name: eat.name, text: eat.what ?? '', priceLevel: eat.priceLevel, slug: item.slug }) : null;
        // The example friends stop counting once you follow someone real.
        const exampleOff = info.example && mine != null && !mine.friends.examples;
        const used = exampleOff ? { ...info, friendScore: null, friendRecommended: false, note: 'Judged on your taste' } : info;
        const score = v ? v.score : itemScore(profile, { ...used, placeScore: featuresForSlug(item.slug)?.baseScore ?? null });
        return { score, note: v?.reason ?? used.note };
      },
      tastes: topTastes(profile),
      isSaved: (slug) => {
        const f = featuresForSlug(slug);
        return !!f && profile.saved[f.key] != null;
      },
    };
  }, [profile, friends, signals, usingFriends, hotelPrefs, lovedHotels, rec, mine]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTaste(): TasteValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTaste must be used inside <TasteProvider>');
  return v;
}

/** Friendly names for holiday types ("Your taste" on You). */
export const TASTE_LABELS: Record<string, string> = {
  beach: 'Beaches',
  island: 'Islands',
  city: 'City breaks',
  culture: 'Culture',
  food: 'Food',
  lakes: 'Lakes',
  mountains: 'Mountains',
  ski: 'Skiing',
  hiking: 'Walking',
  outdoors: 'Nature',
  slow: 'Slow trips',
  coast: 'The coast',
  wellness: 'Wellness',
  nightlife: 'Nightlife',
  countryside: 'Countryside',
  history: 'History',
  themeparks: 'Theme parks',
  family: 'Family',
  wildlife: 'Wildlife',
  luxury: 'Treats',
  tropical: 'Tropical beaches',
  shortbreak: 'Short breaks',
  // Owner, 3 Dec 2026: new stamps shared by profiles and destination pages (lib/destinationTags.ts).
  romance: 'Romance',
  adventure: 'Adventure',
};

/** One line on how your scores are worked out, e.g. under Home's top pick. */
export function tasteNote(p: Profile, usingFriends = true): string {
  const bits = [
    p.counts.trips ? `${p.counts.trips} ${p.counts.trips === 1 ? 'trip' : 'trips'}` : null,
    p.counts.wish + p.counts.lists ? `${p.counts.wish + p.counts.lists} saved ${p.counts.wish + p.counts.lists === 1 ? 'place' : 'places'}` : null,
    p.counts.views ? `the ${p.counts.views === 1 ? 'place' : `${p.counts.views} places`} you’ve looked at` : null,
  ].filter(Boolean);
  return bits.length
    ? `Your scores use your ${bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}` : bits[0]}${usingFriends ? ', plus your friends’ ratings' : ''}.`
    : usingFriends
      ? 'Add trips and save places, and these scores become yours.'
      : 'Add trips and save places, and these scores become yours. Friends’ scores are switched off.';
}
