import { featuresForPlace } from './placeFeatures';
import { getPlace } from './sample';
import { samplePeople, tripsOf } from './samplePeople';

/**
 * "Popular on COVA" (owner, 1 Dec 2026: "if they have no friends, do popular on cova … popular users or we think you'd
 * like based on their taste input. Users with similar taste and are popular"). Pure, so it's tested
 * (tests/suggest.test.mjs). The people come from the database's suggested_people() (public adults only, rule 3) or,
 * until there are any, the example friends.
 *
 * Order: how alike your taste is (the kinds of places on their shared trips against yours) and how popular they are
 * (followers, on a log scale so one star doesn't drown everyone), plus a little for someone who already follows you.
 * Taste only counts once we know yours. The reason under each person is the truest one: what you both love, their
 * followers, or that they follow you.
 */

export type Suggestion = {
  id: string;
  name: string;
  handle: string | null;
  avatarPath: string | null;
  followers: number;
  trips: number;
  /** Main places of trips they share with everyone. */
  places: string[];
  followsYou: boolean;
  /** One of the example friends (until there are real people to suggest). */
  example?: boolean;
};
export type RankedSuggestion = Suggestion & { reason: string; similarity: number; value: number };

const WORDS: Record<string, string> = {
  beach: 'beaches',
  island: 'islands',
  city: 'city breaks',
  culture: 'culture',
  food: 'food',
  lakes: 'lakes',
  mountains: 'mountains',
  ski: 'skiing',
  hiking: 'walking',
  outdoors: 'the outdoors',
  slow: 'slow holidays',
  coast: 'the coast',
  wellness: 'spas',
  nightlife: 'nightlife',
  countryside: 'the countryside',
  history: 'history',
  themeparks: 'theme parks',
  family: 'family trips',
  wildlife: 'wildlife',
  luxury: 'luxury stays',
  tropical: 'the tropics',
  shortbreak: 'short breaks',
};

/** The kinds of places on someone's trips, added up. */
export function tasteOfPlaces(places: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const name of places) {
    for (const [t, v] of Object.entries(featuresForPlace({ name, country: '' }).tags)) out[t] = (out[t] ?? 0) + v;
  }
  return out;
}

function cosine(a: Record<string, number>, b: Record<string, number>): number {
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

/** Weights in one place. */
export const SUGGEST = { taste: 0.6, popular: 0.4, followsYou: 0.15, alike: 0.55, minConfidence: 0.2 };

export function rankSuggestions(people: Suggestion[], me: { tags: Record<string, number>; confidence: number }, limit = 10): RankedSuggestion[] {
  const maxF = Math.max(1, ...people.map((p) => p.followers));
  const knowYou = me.confidence >= SUGGEST.minConfidence && Object.values(me.tags).some((v) => v > 0);
  const mine = Object.fromEntries(Object.entries(me.tags).filter(([, v]) => v > 0));
  // How much each kind of place shows up across everyone here, so a reason names what sets a person apart (nearly
  // every place has food, so "food" says little).
  const tastes = new Map(people.map((p) => [p.id, tasteOfPlaces(p.places)]));
  const shares = [...tastes.values()].map((t) => {
    const top = Math.max(1, ...Object.values(t));
    return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v / top]));
  });
  const usual = (t: string) => shares.reduce((a, s) => a + (s[t] ?? 0), 0) / Math.max(1, shares.length);
  return people
    .map((p) => {
      const theirs = tastes.get(p.id)!;
      const similarity = knowYou && p.places.length ? Math.max(0, cosine(mine, theirs)) : 0;
      const popular = Math.log1p(p.followers) / Math.log1p(maxF);
      const value = SUGGEST.taste * similarity + SUGGEST.popular * popular + (p.followsYou ? SUGGEST.followsYou : 0);
      // What you share, led by what sets them apart (Sam: skiing; Maya: islands), so each reason says something.
      const top = Math.max(1, ...Object.values(theirs));
      const shared = Object.keys(mine)
        .filter((t) => WORDS[t] && (theirs[t] ?? 0) / top >= 0.4 && mine[t] >= 0.2)
        .sort((a, b) => (theirs[b] ?? 0) / top - usual(b) - ((theirs[a] ?? 0) / top - usual(a)))
        .slice(0, 2);
      const reason =
        similarity >= SUGGEST.alike && shared.length
          ? `Also loves ${shared.map((t) => WORDS[t]).join(' and ')}`
          : similarity >= SUGGEST.alike
            ? 'Similar taste to you'
            : p.followsYou
              ? 'Follows you'
              : p.followers > 0
                ? `${p.followers} ${p.followers === 1 ? 'follower' : 'followers'}`
                : p.trips > 0
                  ? `${p.trips} ${p.trips === 1 ? 'trip' : 'trips'}`
                  : 'New here';
      return { ...p, reason, similarity, value };
    })
    .sort((a, b) => b.value - a.value || b.followers - a.followers)
    .slice(0, limit);
}

/** The example friends as suggestions: their trips' places and how many of the others follow them. */
export function exampleSuggestions(): Suggestion[] {
  return samplePeople.map((p) => {
    const trips = tripsOf(p);
    return {
      id: p.id,
      name: p.name,
      handle: p.handle,
      avatarPath: null,
      followers: p.followers.length,
      trips: trips.length,
      places: trips.map((t) => getPlace(t.slug)?.name).filter((n): n is string => !!n),
      followsYou: p.followsYou,
      example: true,
    };
  });
}
