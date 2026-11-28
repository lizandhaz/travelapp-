import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator } from 'react-native';

import { TripStory } from '@/components/TripStory';
import { LoadFailed, Screen } from '@/components/ui';
import { colors } from '@/constants/theme';
import { useFriendTrip } from '@/lib/friendsFeed';
import NotFound from '../+not-found';

/**
 * A friend's whole trip (sample id like "maya-hydra", or a real trip's id): the same travel story as a postcard opens
 * (components/TripStory.tsx), so there's one full trip page. Opened from Saved, profiles and older links.
 */
export default function FriendTripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { trip, loading, error, retry } = useFriendTrip(id);
  if (!trip)
    return loading ? (
      <Screen>
        <ActivityIndicator color={colors.accent} style={{ marginTop: 120 }} />
      </Screen>
    ) : error ? (
      <LoadFailed message={error} onRetry={retry} />
    ) : (
      <NotFound />
    );
  return (
    <Screen noTopInset>
      <TripStory trip={trip} />
    </Screen>
  );
}
