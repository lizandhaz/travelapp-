import { useLocalSearchParams } from 'expo-router';

import { FriendTripPage, TripLoading } from '@/components/FriendTripPage';
import { LoadFailed } from '@/components/ui';
import { useFriendTrip } from '@/lib/friendsFeed';
import NotFound from '../+not-found';

/**
 * A friend's trip (sample id like "maya-hydra", or a real trip's id), from a profile's grid of trips, Saved and place
 * pages: the same small trip page as postcard/[id] (components/FriendTripPage.tsx).
 */
export default function FriendTripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { trip, loading, error, retry } = useFriendTrip(id);
  if (!trip) return loading ? <TripLoading /> : error ? <LoadFailed message={error} onRetry={retry} /> : <NotFound />;
  return <FriendTripPage trip={trip} />;
}
