import { useLocalSearchParams } from 'expo-router';

import { FriendTripPage, TripLoading } from '@/components/FriendTripPage';
import { LoadFailed } from '@/components/ui';
import { useFriendTrip } from '@/lib/friendsFeed';
import { getPostcard } from '@/lib/postcards';
import NotFound from '../+not-found';

/**
 * A friend's trip from a postcard in the feed ("Their trip →") or from Postcards (id = the Postcard's id, or the
 * trip's id): the small trip page (components/FriendTripPage.tsx).
 */
export default function PostcardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const fromPostcard = getPostcard(id)?.trip ?? null;
  const loaded = useFriendTrip(fromPostcard ? undefined : id);
  const trip = fromPostcard ?? loaded.trip;
  if (!trip) return loaded.loading ? <TripLoading /> : loaded.error ? <LoadFailed message={loaded.error} onRetry={loaded.retry} /> : <NotFound />;
  return <FriendTripPage trip={trip} />;
}
