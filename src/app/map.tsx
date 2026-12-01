import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { TravelMapFull, TravelMapLocked } from '@/components/TravelMap';
import { Text } from '@/components/Text';
import { BackButton, Button, PageTitle, Screen } from '@/components/ui';
import { colors, GUTTER } from '@/constants/theme';
import { usePersonMap, useTravelPlaces } from '@/lib/travelPlaces';

const countLabel = (n: number) => `${n} ${n === 1 ? 'country' : 'countries'}`;

/**
 * The full travel map: yours (from You), or someone else's (owner, 1 Dec 2026: ?user=<id> for a real person, ?who=<id>
 * for an example friend), with only what they share with you. Theirs can be compared with yours.
 */
export default function MapScreen() {
  const { user, who } = useLocalSearchParams<{ user?: string; who?: string }>();
  const theirs = !!(user || who);
  const mine = useTravelPlaces();
  const other = usePersonMap({ user, who });

  if (theirs) {
    const map = other.map;
    return (
      <Screen>
        <View style={{ paddingHorizontal: GUTTER, paddingTop: 14 }}>
          <BackButton />
        </View>
        {other.loading ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
        ) : other.failed ? (
          <Text variant="body" accessibilityRole="alert" style={{ paddingHorizontal: GUTTER, marginTop: 20 }}>
            {other.failed}
          </Text>
        ) : !map ? (
          <Text variant="body" style={{ paddingHorizontal: GUTTER, marginTop: 20 }}>
            This map isn’t available.
          </Text>
        ) : map.locked ? (
          <TravelMapLocked first={map.first} canFollow={false} />
        ) : (
          <>
            <PageTitle label={countLabel(map.countries)}>
              <AccentTitle before={`${map.first}’s travel`} accent="map" />
            </PageTitle>
            <TravelMapFull been={map.been} wish={map.wish} whose={map.first} mine={mine && !mine.failed ? mine : null} />
            {!map.been.length && !map.wish.length && (
              <Text variant="small" style={{ paddingHorizontal: GUTTER, marginTop: 12 }}>
                Nothing on {map.first}’s map yet.
              </Text>
            )}
          </>
        )}
      </Screen>
    );
  }

  const data = mine;
  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14 }}>
        <BackButton />
      </View>
      <PageTitle label={data && !data.failed ? countLabel(data.countries) : 'Your travel map'}>
        <AccentTitle before="Your travel" accent="map" />
      </PageTitle>
      {data?.failed ? (
        <View style={{ paddingHorizontal: GUTTER, gap: 14, alignItems: 'flex-start' }}>
          <Text variant="body" accessibilityRole="alert">
            {data.failed}
          </Text>
          {!!data.retry && <Button title="Try again" kind="outline" onPress={data.retry} />}
        </View>
      ) : data ? (
        <TravelMapFull been={data.been} wish={data.wish} />
      ) : (
        <ActivityIndicator color={colors.accent} />
      )}
      {data && !data.failed && !data.been.length && !data.wish.length && (
        <Text variant="small" style={{ paddingHorizontal: GUTTER, marginTop: 12 }}>
          Add trips and save places, and they’ll appear here.
        </Text>
      )}
    </Screen>
  );
}
