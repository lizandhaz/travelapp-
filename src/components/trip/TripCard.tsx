import { router } from 'expo-router';

import { TripTile, quoted, type TripBox } from '@/components/profile';
import { countryOf } from '@/lib/knownPlaces';
import { monthYear } from '@/lib/months';
import { photoForPlaceName } from '@/lib/sample';
import { formatScore } from '@/lib/score';
import type { Trip } from '@/lib/trips';
import { useTripPhoto } from '@/lib/useTripPhoto';

/**
 * One of your trips in You's grid (owner, Nov 2026): the front of its postcard at the size the grid gives it. Your
 * cover photo, else the place's own photo, else the travel map; the place, country, month and score. Tap to open it.
 */
export function TripCard({ trip, box }: { trip: Trip; box: TripBox }) {
  const main = trip.stops[0];
  const cover = trip.photoPaths[0] ?? null;
  const photoUrl = useTripPhoto(cover);
  const month = monthYear(trip.month);
  const country = main ? countryOf(main) : '';
  return (
    <TripTile
      item={{
        id: trip.id,
        who: 'You',
        face: null,
        place: main?.name ?? '',
        region: country,
        country,
        month: month.toUpperCase(),
        photo: cover ? null : main ? photoForPlaceName(main.name, trip.id) : null,
        photoUri: photoUrl ?? null,
        quote: quoted(trip.note),
        score: trip.score,
        stayType: trip.stay?.type ?? '',
        stayName: trip.stay?.name ?? '',
        stayScore: trip.stay?.score ?? null,
        slug: '',
      }}
      box={box}
      onPress={() => router.push(`/trip/${trip.id}`)}
      accessibilityLabel={`${main?.name}, ${month}, ${formatScore(trip.score)} out of 10. Open the trip`}
    />
  );
}
