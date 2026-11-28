import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { TripStory } from '@/components/TripStory';
import { BackButton, LoadFailed, Screen } from '@/components/ui';
import { colors, GUTTER } from '@/constants/theme';
import type { FriendTrip } from '@/lib/friendTrips';
import { useFriendTrip } from '@/lib/friendsFeed';
import { getPostcard } from '@/lib/postcards';
import NotFound from '../+not-found';

/**
 * A friend's trip, opened from a postcard in the friends feed or from Postcards: their whole trip as a travel story
 * (components/TripStory.tsx, owner Nov 2026). id = the Postcard's id, or the friend's trip id ("maya-hydra").
 */
export default function PostcardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const fromPostcard = getPostcard(id)?.trip ?? null;
  const loaded = useFriendTrip(fromPostcard ? undefined : id);
  const trip = fromPostcard ?? loaded.trip;
  if (!trip) return loaded.loading ? <Loading /> : loaded.error ? <LoadFailed message={loaded.error} onRetry={loaded.retry} /> : <NotFound />;
  return <TripPage trip={trip} />;
}

function TripPage({ trip }: { trip: FriendTrip }) {
  return (
    <Screen noTopInset>
      <TripStory trip={trip} />
    </Screen>
  );
}

function Loading() {
  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 12, gap: 40 }}>
        <BackButton />
        <ActivityIndicator color={colors.accent} />
      </View>
    </Screen>
  );
}
