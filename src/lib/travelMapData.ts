import { countryOf } from './knownPlaces';
import { firstName } from './names';
import { slugForPlaceName } from './placeStays';
import { getPlace } from './sample';
import { boardsOf, getPerson, tripsOf } from './samplePeople';
import type { Place } from './trips';

// The pure part of travel maps (tests/travelMap.test.mjs): places, counts, comparing two maps and example friends' maps.
// Loading real people's maps is in lib/travelPlaces.ts.

/**
 * A place on a travel map, and the page it opens (their trip, else the place's page). Places are only ever a town, city
 * or country, drawn where that place is (lib/geo.ts): never an address or where someone is now.
 */
export type MapPlace = Place & { href: string | null };

/** Where a place on someone else's map opens: its place page, when we have one ("Chania" → Crete). */
export function placeHref(name: string): string | null {
  const slug = slugForPlaceName(name);
  return slug ? `/place/${slug}` : null;
}

const keyOf = (p: Place) => `${p.name.trim().toLowerCase().replace(/^the /, '')}|${p.country.trim().toLowerCase()}`;

/** Each place once, keeping the first (newest) trip's link. */
export function uniquePlaces(list: MapPlace[]): MapPlace[] {
  const seen = new Map<string, MapPlace>();
  for (const p of list) if (!seen.has(keyOf(p))) seen.set(keyOf(p), p);
  return [...seen.values()];
}

/** How many countries, for "11 countries" beside the map's title. */
export function countriesOf(list: Place[]): number {
  return new Set(list.map((p) => p.country.trim().toLowerCase()).filter(Boolean)).size;
}

/**
 * Their map against yours (owner, 1 Dec 2026, "compare with your own map"): places you've both been, and places they've
 * been that are on your Want to go list.
 */
export function compareMaps(theirs: { been: Place[] }, mine: { been: Place[]; wish: Place[] }) {
  const myBeen = new Set(mine.been.map(keyOf));
  const myWish = new Set(mine.wish.map(keyOf));
  return {
    both: theirs.been.filter((p) => myBeen.has(keyOf(p))).map(keyOf),
    onYourList: theirs.been.filter((p) => myWish.has(keyOf(p))).map(keyOf),
  };
}
export const placeKey = keyOf;

/** Someone else's map: whose (real person by id, or an example friend by name), and what you're allowed to see. */
export type PersonMap = { name: string; first: string; been: MapPlace[]; wish: MapPlace[]; countries: number; locked: boolean };

/** An example friend's map: their trips and their Want to go board (each → the place). */
export function sampleMap(who: string): PersonMap | null {
  const person = getPerson(who);
  if (!person) return null;
  const placeOf = (slug: string, href: string): MapPlace | null => {
    const p = getPlace(slug);
    return p ? { name: p.name, country: countryOf({ name: p.name, country: p.region.split(', ').pop() ?? '' }), href } : null;
  };
  const been = uniquePlaces(tripsOf(person).map((t) => placeOf(t.slug, `/place/${t.slug}`)).filter((p): p is MapPlace => !!p));
  const wish = uniquePlaces((boardsOf(person)[0]?.slugs ?? []).map((slug) => placeOf(slug, `/place/${slug}`)).filter((p): p is MapPlace => !!p));
  return { name: person.name, first: firstName(person.name), been, wish, countries: countriesOf(been), locked: false };
}

