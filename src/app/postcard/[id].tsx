import { useLocalSearchParams } from 'expo-router';

import { TripLoading, TripRedirect } from '@/components/TripRedirect';
import { LoadFailed } from '@/components/ui';
import { useFriendTrip } from '@/lib/friendsFeed';
import { getPostcard } from '@/lib/postcards';
import NotFound from '../+not-found';

/**
 * A friend's trip from a postcard in the feed or from Postcards (id = the Postcard's id, or the trip's id). It opens on
 * the friend's profile with the trip at the top (owner, Nov 2026: no separate trip page).
 */
export default function PostcardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const fromPostcard = getPostcard(id)?.trip ?? null;
  const loaded = useFriendTrip(fromPostcard ? undefined : id);
  const trip = fromPostcard ?? loaded.trip;
  if (!trip) return loaded.loading ? <TripLoading /> : loaded.error ? <LoadFailed message={loaded.error} onRetry={loaded.retry} /> : <NotFound />;
  return <TripRedirect trip={trip} />;
}
