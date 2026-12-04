import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Text } from '@/components/Text';
import { TripForm } from '@/components/trip/TripForm';
import { BackButton, LoadFailed, Screen } from '@/components/ui';
import { colors, GUTTER } from '@/constants/theme';
import { fetchTrip, type Trip } from '@/lib/trips';

export default function EditTrip() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let live = true;
    fetchTrip(id)
      .then((t) => live && setTrip(t))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [id, tries]);

  if (trip) {
    return <TripForm initial={trip} back onSaved={() => router.back()} />;
  }
  if (error) {
    return (
      <LoadFailed
        message={error}
        onRetry={() => {
          setError(null);
          setTries((n) => n + 1);
        }}
      />
    );
  }
  return (
    <Screen>
      <View style={{ padding: GUTTER, paddingTop: 20, gap: 12 }}>
        <BackButton />
        {trip === null ? (
          <Text variant="body">That trip couldn’t be found. It may have been deleted.</Text>
        ) : (
          <ActivityIndicator color={colors.accent} />
        )}
      </View>
    </Screen>
  );
}
