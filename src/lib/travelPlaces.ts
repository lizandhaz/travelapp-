import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { fetchBoards, fetchBoardsOf, type BoardItem } from './boards';
import { fetchTripsOfPerson } from './friendsFeed';
import { fetchProfileCard } from './profiles';
import { countryOf } from './knownPlaces';
import { firstName } from './names';
import { getPlace, places as samplePlaces } from './sample';
import { countriesIn, fetchMyTrips, type Trip } from './trips';
import { countriesOf, placeHref, sampleMap, uniquePlaces, type MapPlace, type PersonMap } from './travelMapData';

export { compareMaps, countriesOf, placeKey, sampleMap, uniquePlaces, type MapPlace, type PersonMap } from './travelMapData';

/** Places you've been (every stop on your trips, once each), opening the trip. */
export function beenPlaces(trips: Trip[]): MapPlace[] {
  const seen = new Map<string, MapPlace>();
  for (const t of trips)
    for (const s of t.stops) {
      const place = { name: s.name, country: countryOf(s) };
      const key = `${place.name.toLowerCase()}|${place.country.toLowerCase()}`;
      if (!seen.has(key)) seen.set(key, { ...place, href: `/trip/${t.id}` });
    }
  return [...seen.values()];
}

/** Places on your Want to go list, opening their place page when there is one. */
export function wishPlaces(items: BoardItem[]): MapPlace[] {
  return items.filter((i) => i.kind === 'place').map((i) => {
    const n = i.name.trim().toLowerCase().replace(/^the /, '');
    const slug = i.slug && getPlace(i.slug) ? i.slug : samplePlaces.find((p) => p.name.toLowerCase().replace(/^the /, '') === n)?.slug;
    return { name: i.name, country: countryOf(i), href: slug ? `/place/${slug}` : null };
  });
}

/** Your map's places, loaded each time the screen comes into view (for the full-screen map). */
export function useTravelPlaces() {
  const [data, setData] = useState<{ been: MapPlace[]; wish: MapPlace[]; countries: number; failed?: string; retry?: () => void } | null>(null);
  // Bumped by "Try again" after a failed load, which runs the load again.
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([fetchMyTrips(), fetchBoards().catch(() => [])])
        .then(([trips, boards]) => {
          if (!active) return;
          setData({
            been: beenPlaces(trips),
            wish: wishPlaces(boards.find((b) => b.kind === 'wish')?.items ?? []),
            countries: countriesIn(trips),
          });
        })
        // A failed load says so, rather than an empty map that looks like you've been nowhere (overnight audit).
        .catch((e: Error) => {
          if (!active) return;
          const retry = () => {
            setData(null);
            setAttempt((n) => n + 1);
          };
          setData({ been: [], wish: [], countries: 0, failed: e.message, retry });
        });
      return () => {
        active = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- `attempt` is only here to run the load again
    }, [attempt]),
  );
  return data;
}

/**
 * A real person's map, only what they share with you (owner, 1 Dec 2026): nothing unless they share their stats and
 * travel map with you (profile_card: everyone, or accepted followers; a private account = accepted followers only);
 * Been from the trips you're allowed to see (never "Just me" trips); Want to go only if their Want to go board is
 * visible to you (they can keep it to themselves: Settings → Privacy). The database enforces every part of this.
 */
export async function loadUserMap(userId: string): Promise<PersonMap | null> {
  const card = await fetchProfileCard(userId);
  if (!card) return null;
  const first = firstName(card.name);
  if (!card.seeStats) return { name: card.name, first, been: [], wish: [], countries: 0, locked: true };
  const person = { userId: card.id, name: card.name, handle: card.handle, avatarPath: card.avatarPath };
  const [trips, boards] = await Promise.all([card.seeTrips ? fetchTripsOfPerson(person) : Promise.resolve([]), card.seeBoards ? fetchBoardsOf(card.id) : Promise.resolve([])]);
  const been = uniquePlaces(trips.map((t) => ({ name: t.place, country: countryOf({ name: t.place, country: t.country }), href: placeHref(t.place) })));
  const wish = uniquePlaces(wishPlaces(boards.find((b) => b.kind === 'wish')?.items ?? []));
  return { name: card.name, first, been, wish, countries: countriesOf(been), locked: false };
}

/** Someone's map for the full-screen map: an example friend straight away, a real person once loaded. */
export function usePersonMap({ user, who }: { user?: string; who?: string }): { map: PersonMap | null; loading: boolean; failed: string | null } {
  const sample = who ? sampleMap(who) : null;
  const [real, setReal] = useState<{ id: string; map: PersonMap | null; failed: string | null } | null>(null);
  useEffect(() => {
    if (!user) return;
    let live = true;
    loadUserMap(user)
      .then((map) => live && setReal({ id: user, map, failed: null }))
      .catch((e: Error) => live && setReal({ id: user, map: null, failed: e.message }));
    return () => {
      live = false;
    };
  }, [user]);
  if (who) return { map: sample, loading: false, failed: null };
  const mine = real && real.id === user ? real : null;
  return { map: mine?.map ?? null, loading: !!user && !mine, failed: mine?.failed ?? null };
}
