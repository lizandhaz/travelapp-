import { ScrollView, View } from 'react-native';

import { GUTTER } from '@/constants/theme';
import { TasteStamp } from './TasteStamp';
import { Text } from './Text';

/**
 * The taste section on a profile as postage stamps (owner, 1 Dec 2026: "boring right now… editorial, warm and
 * travel-inspired"; chose the stamps from three designs): each taste a small perforated stamp like the score stamp, with
 * a line drawing (components/TasteIcons.tsx) and its name underneath, gently tilted in a row that scrolls sideways. A
 * quick "thud" when pressed, then the taste's page (taste/[tag]). Up to eight tastes. The stamp itself is the shared
 * TasteStamp (also on destination pages).
 */
const MAX = 8;

export function TasteSection({ label, tastes }: { label: string; tastes: string[] }) {
  const shown = tastes.slice(0, MAX);
  if (!shown.length) return null;
  return (
    <View style={{ marginTop: 26, gap: 8 }}>
      <Text variant="label" style={{ fontSize: 10, paddingHorizontal: GUTTER }}>
        {label}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 6, alignItems: 'center' }}>
        {shown.map((t, i) => (
          <TasteStamp key={t} tag={t} i={i} />
        ))}
      </ScrollView>
    </View>
  );
}
