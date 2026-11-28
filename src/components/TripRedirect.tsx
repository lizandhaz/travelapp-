import { Redirect, type Href } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { colors, GUTTER } from '@/constants/theme';
import type { FriendTrip } from '@/lib/friendTrips';
import type { RealFriendTrip } from '@/lib/friendsFeed';
import { getPerson } from '@/lib/samplePeople';
import { FlipPostcard } from './FeedPostcards';
import { friendTripItem } from './profile';
import { BackButton, Screen } from './ui';

/** Where a friend's trip lives: their profile, with the trip shown at the top. null when there's no profile to open. */
export function tripProfileHref(trip: FriendTrip | RealFriendTrip): Href | null {
  if ('real' in trip && trip.real) return { pathname: '/user/[id]', params: { id: trip.ownerId, trip: trip.id } };
  const person = getPerson(trip.who);
  return person ? { pathname: '/person/[who]', params: { who: person.id, trip: trip.id } } : null;
}

/**
 * A friend's trip opens on their profile (owner, Nov 2026: the separate trip page was "too much going on"), so the old
 * trip links (postcard/[id], friend-trip/[id]) hand over to it. With no profile to open, just the postcard.
 */
export function TripRedirect({ trip }: { trip: FriendTrip | RealFriendTrip }) {
  const href = tripProfileHref(trip);
  if (href) return <Redirect href={href} />;
  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 20 }}>
        <BackButton />
        <FlipPostcard item={friendTripItem(trip)} link={false} />
      </View>
    </Screen>
  );
}

export function TripLoading() {
  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 40 }}>
        <BackButton />
        <ActivityIndicator color={colors.accent} />
      </View>
    </Screen>
  );
}
