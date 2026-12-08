import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { ShareIcon } from '@/components/Icons';
import { Text } from '@/components/Text';
import { TripCard } from '@/components/trip/TripCard';
import { BackButton, Button, Screen } from '@/components/ui';
import { APP_NAME } from '@/constants/brand';
import { appWidth, colors, fonts, GUTTER } from '@/constants/theme';
import { longMonth } from '@/lib/months';
import { shareText } from '@/lib/share';
import { fetchMyTrips, type Trip } from '@/lib/trips';
import { yearShareText, yearSummary } from '@/lib/yearInTravel';

/**
 * "Your 2026 in postcards" (owner, 8 Dec 2026, after Beli's "Your 2026 Plated"), from Home's December/January banner:
 * your year in a few numbers (trips, countries, nights away), the countries that were new to you, your top trip, then
 * every postcard from that year, and Share (plain text: places and scores, never a location or link).
 */
export default function YearInTravel() {
  const { y } = useLocalSearchParams<{ y?: string }>();
  const year = Number(y) || new Date().getFullYear();
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [shared, setShared] = useState<string | null>(null);
  useEffect(() => {
    fetchMyTrips()
      .then(setTrips)
      .catch(() => setTrips([]));
  }, []);

  const width = appWidth();
  const half = Math.floor((width - GUTTER * 2 - 12) / 2);
  const s = trips ? yearSummary(trips, year) : null;

  const share = async () => {
    if (!s) return;
    const r = await shareText(`My ${year} in postcards`, yearShareText(s, APP_NAME));
    setShared(r === 'copied' ? 'Copied, ready to paste' : null);
  };

  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 8 }}>
        <BackButton />
      </View>
      <View style={{ paddingHorizontal: GUTTER, marginTop: 18 }}>
        <Text variant="kicker">Your year</Text>
        <AccentTitle before={`Your ${year} in`} accent="postcards" />
      </View>

      {!s ? (
        <ActivityIndicator color={colors.muted} style={{ marginTop: 40 }} />
      ) : !s.trips.length ? (
        <Text variant="bodySoft" style={{ paddingHorizontal: GUTTER, marginTop: 20 }}>
          No trips in {year} yet. Add one with the + below and it will show here.
        </Text>
      ) : (
        <>
          {/* The year in three numbers, one serif line with thin dividers (like a profile's stats). */}
          <View style={{ flexDirection: 'row', marginHorizontal: GUTTER, marginTop: 22, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line }}>
            {[
              [s.trips.length, s.trips.length === 1 ? 'Trip' : 'Trips'],
              [s.countries.length, s.countries.length === 1 ? 'Country' : 'Countries'],
              [s.nights, 'Nights away'],
            ].map(([n, label], i) => (
              <View key={String(label)} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderColor: colors.line }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 28, color: colors.ink }}>{n}</Text>
                <Text variant="label">{label}</Text>
              </View>
            ))}
          </View>

          <View style={{ paddingHorizontal: GUTTER, marginTop: 22, gap: 6 }}>
            <Text variant="label">Where you went</Text>
            <Text style={{ fontSize: 26, lineHeight: 34 }} accessibilityLabel={s.countries.map((c) => c.name).join(', ')}>
              {s.countries.map((c) => c.flag).join(' ')}
            </Text>
            <Text variant="body">{s.countries.map((c) => c.name).join(' · ')}</Text>
            {s.newCountries.length > 0 && (
              <Text variant="small" style={{ color: colors.accentText }}>
                New to you: {s.newCountries.join(', ')}
              </Text>
            )}
            <Text variant="small">Away in {s.months.map((m) => longMonth(m).split(' ')[0]).join(', ')}</Text>
          </View>

          {s.top && (
            <View style={{ paddingHorizontal: GUTTER, marginTop: 26 }}>
              <Text variant="label" style={{ marginBottom: 10 }}>Your top trip</Text>
              <TripCard trip={s.top} box={{ width: width - GUTTER * 2, height: Math.round((width - GUTTER * 2) * 0.66), compact: false }} />
            </View>
          )}

          {s.trips.length > 1 && (
            <View style={{ paddingHorizontal: GUTTER, marginTop: 26 }}>
              <Text variant="label" style={{ marginBottom: 10 }}>Every postcard</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                {s.trips.filter((t) => t.id !== s.top?.id).map((t) => (
                  <TripCard key={t.id} trip={t} box={{ width: half, height: Math.round(half * 1.2), compact: true }} />
                ))}
              </View>
            </View>
          )}

          <View style={{ paddingHorizontal: GUTTER, marginTop: 28, gap: 8 }}>
            <Button title="Share your year" kind="accent" icon={<ShareIcon color={colors.onDark} />} onPress={share} />
            {!!shared && <Text variant="small" style={{ textAlign: 'center' }}>{shared}</Text>}
          </View>
        </>
      )}
    </Screen>
  );
}
