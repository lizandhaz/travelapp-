import { useLocalSearchParams } from 'expo-router';

import { TripLoading, TripRedirect } from '@/components/TripRedirect';
import { LoadFailed } from '@/components/ui';
import { useFriendTrip } from '@/lib/friendsFeed';
import NotFound from '../+not-found';

/**
 * A friend's trip (sample id like "maya-hydra", or a real trip's id), from Saved, place pages and older links. It opens
 * on the friend's profile with the trip at the top (owner, Nov 2026: no separate trip page).
 */
export default function FriendTripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { trip, loading, error, retry } = useFriendTrip(id);
  if (!trip) return loading ? <TripLoading /> : error ? <LoadFailed message={error} onRetry={retry} /> : <NotFound />;
  return <TripRedirect trip={trip} />;
}
