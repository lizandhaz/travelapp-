import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { colors, GUTTER } from '@/constants/theme';
import { tripPlace, type FriendTrip } from '@/lib/friendTrips';
import type { RealFriendTrip } from '@/lib/friendsFeed';
import { getPlace } from '@/lib/sample';
import { getPerson } from '@/lib/samplePeople';
import { FlipPostcard } from './FeedPostcards';
import { friendTripItem } from './profile';
import { SafetySheet } from './SafetySheet';
import { Text } from './Text';
import { TripPeople } from './TripPeople';
import { BackButton, Screen } from './ui';

/**
 * A friend's trip on its own small page (owner, Nov 2026: the long travel-story page was "too much going on"; trips in
 * a profile's grid still need somewhere to open). Just the postcard you turn over, who posted it with Like / Comment /
 * Save, then a few quiet lines only when they said them (where they stayed, where they ate, a top tip) and small links.
 * Used by app/postcard/[id] and app/friend-trip/[id].
 */
export function FriendTripPage({ trip }: { trip: FriendTrip | RealFriendTrip }) {
  const [safety, setSafety] = useState(false);
  const real = 'real' in trip && trip.real ? trip : null;
  const person = real ? null : getPerson(trip.who);
  const profile: Href | null = real ? { pathname: '/user/[id]', params: { id: real.ownerId } } : person ? { pathname: '/person/[who]', params: { who: person.id } } : null;
  const place = tripPlace(trip);
  const hasPage = !!getPlace(trip.slug);
  const eats = trip.eats.map((e) => e.name).slice(0, 3);
  const tip = trip.tips[0]?.tip ?? null;
  const lines: [string, string][] = [];
  if (trip.stay?.name) lines.push(['Stayed at', [trip.stay.name, trip.stay.type].filter(Boolean).join(' · ')]);
  if (eats.length) lines.push(['Ate at', eats.join(', ')]);
  if (tip) lines.push(['Top tip', tip]);
  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 18 }}>
        <BackButton />
        <FlipPostcard item={friendTripItem(trip)} link={false} profile={profile} />
        {real && <TripPeople tripId={trip.id} />}
        {lines.length > 0 && (
          <View style={{ borderTopWidth: 1, borderColor: colors.line }}>
            {lines.map(([label, text]) => (
              <View key={label} style={{ flexDirection: 'row', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.line }}>
                <Text variant="label" style={{ width: 84, fontSize: 10, marginTop: 3 }}>
                  {label}
                </Text>
                <Text variant="body" style={{ flex: 1 }}>
                  {text}
                </Text>
              </View>
            ))}
          </View>
        )}
        <View style={{ gap: 12, alignItems: 'flex-start' }}>
          {hasPage && (
            <Pressable onPress={() => router.push(`/place/${trip.slug}`)} accessibilityRole="link" hitSlop={8}>
              <Text variant="link">More about {place} →</Text>
            </Pressable>
          )}
          {real ? (
            <Pressable onPress={() => setSafety(true)} accessibilityRole="button" hitSlop={8}>
              <Text variant="tiny">Report this trip or block {trip.who}</Text>
            </Pressable>
          ) : (
            <Text variant="tiny">Example trip. Your friends’ real trips show once you follow them.</Text>
          )}
        </View>
      </View>
      {real && <SafetySheet target={{ userId: String(real.ownerId), tripId: trip.id, name: trip.who }} visible={safety} onClose={() => setSafety(false)} onBlocked={() => router.back()} />}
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
