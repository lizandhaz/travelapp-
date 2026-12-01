import { View } from 'react-native';

import { TasteSection } from '@/components/TasteBadges';
import { Text } from '@/components/Text';
import { BackButton, Screen } from '@/components/ui';
import { colors, GUTTER } from '@/constants/theme';
import { TASTE_LABELS } from '@/lib/taste';
import type { TasteDesign } from '@/lib/tasteTrial';

/**
 * TEMPORARY (owner, 1 Dec 2026): the three taste designs side by side, with one taste, four, and every taste we have
 * (plus a new one, "golf", to show the fallback drawing). From Settings → Try out. Remove once one is chosen.
 */
const ALL = [...Object.keys(TASTE_LABELS), 'golf'];
const SETS: [string, string[]][] = [
  ['One taste', ['beach']],
  ['Four tastes', ['beach', 'food', 'island', 'culture']],
  [`Every taste (${ALL.length}, eight show)`, ALL],
];
const DESIGNS: [TasteDesign, string][] = [
  ['stamps', 'a) Postage stamps'],
  ['tags', 'b) Luggage tags'],
  ['passport', 'c) Passport page'],
];

export default function TastePreview() {
  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 6 }}>
        <BackButton />
        <Text variant="label" style={{ marginTop: 14 }}>
          Temporary
        </Text>
        <Text variant="title">Taste designs</Text>
        <Text variant="small">Tap a taste to feel the press, then come back. Pick one in Settings → Try out.</Text>
      </View>
      {DESIGNS.map(([design, title]) => (
        <View key={design} style={{ marginTop: 26, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.line }}>
          <Text variant="heading" style={{ paddingHorizontal: GUTTER }}>
            {title}
          </Text>
          {SETS.map(([name, tastes]) => (
            <View key={name}>
              <Text variant="tiny" style={{ paddingHorizontal: GUTTER, marginTop: 14, marginBottom: -18 }}>
                {name}
              </Text>
              <TasteSection label="Priya’s taste" tastes={tastes} design={design} />
            </View>
          ))}
        </View>
      ))}
      <View style={{ height: 60 }} />
    </Screen>
  );
}
