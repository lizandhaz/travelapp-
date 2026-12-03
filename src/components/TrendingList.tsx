import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, fonts, GUTTER } from '@/constants/theme';
import { MONTHS_LONG } from '@/lib/bestTime';
import type { TrendingItem } from '@/lib/trending';
import { AccentTitle } from './AccentTitle';
import { PlaceThumb } from './lists';
import { Text } from './Text';

/**
 * "Trending in December" on Explore (owner, 3 Dec 2026): a numbered list of ten, in the editorial style of the rest of
 * the app (chosen over a sideways row of cards: Explore already has two sideways rows, and a list shows all ten places
 * and their reasons at a glance, where the numbers mean something). Each row: a big serif number, a small photo, the
 * place in serif, its country and one short reason, and a small olive up arrow when it has climbed since last week.
 * Tap → the place page. lib/trending.ts ranks it; lib/trendingLive.ts loads it.
 */
export function TrendingList({ items, month }: { items: TrendingItem[]; month: number }) {
  if (!items.length) return null;
  return (
    <View>
      <View style={{ paddingHorizontal: GUTTER, marginBottom: 8 }}>
        <AccentTitle before="Trending in" accent={MONTHS_LONG[month]} variant="heading" />
      </View>
      <View style={{ paddingHorizontal: GUTTER }}>
        {items.map((t, i) => (
          <Pressable
            key={t.slug}
            onPress={() => router.push(`/place/${t.slug}`)}
            accessibilityRole="link"
            accessibilityLabel={`Number ${t.rank}, ${t.name}${t.country ? `, ${t.country}` : ''}. ${t.reason}${t.up ? '. Up since last week' : ''}`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line, opacity: pressed ? 0.7 : 1 })}
          >
            <View style={{ width: 34, alignItems: 'center' }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 36, color: t.rank <= 3 ? colors.accentText : colors.ink, fontVariant: ['tabular-nums'] }}>{t.rank}</Text>
              {t.up && <UpArrow />}
            </View>
            <PlaceThumb item={{ slug: t.slug, name: t.name }} size={54} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: 18, lineHeight: 23, color: colors.ink }}>
                {t.name}
              </Text>
              {/* Wraps rather than cutting the reason off on small phones. */}
              <Text variant="small" numberOfLines={2} style={{ color: colors.muted }}>
                {t.country}
                {t.country ? ' · ' : ''}
                <Text variant="small" style={{ color: colors.accentText }}>
                  {t.reason}
                </Text>
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function UpArrow() {
  return (
    <Svg width={12} height={8} viewBox="0 0 12 8" style={{ marginTop: 1 }}>
      <Path d="M6 0.5 L11.5 7.5 H0.5 Z" fill={colors.olive} />
    </Svg>
  );
}
