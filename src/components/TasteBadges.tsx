import { router } from 'expo-router';
import { useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { colors, fonts, GUTTER } from '@/constants/theme';
import { TASTE_LABELS } from '@/lib/taste';
import { perforatedPath } from './ScoreStamp';
import { TasteIcon } from './TasteIcons';
import { Text } from './Text';

/**
 * The taste section on a profile as postage stamps (owner, 1 Dec 2026: "boring right now… editorial, warm and
 * travel-inspired"; chose the stamps from three designs): each taste a small perforated stamp like the score stamp, with
 * a line drawing (components/TasteIcons.tsx) and its name underneath, gently tilted in a row that scrolls sideways. A
 * quick "thud" when pressed, then the taste's page (taste/[tag]). Up to eight tastes.
 */
const MAX = 8;
const nameOf = (t: string) => TASTE_LABELS[t] ?? t.charAt(0).toUpperCase() + t.slice(1);
const open = (t: string) => router.push({ pathname: '/taste/[tag]', params: { tag: t } });
/** A gentle, uneven tilt, the same for each position every time. */
const TILT = [-3, 2, -1.5, 3, -2.5, 1.5, -1, 2.5];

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
          <Stamp key={t} tag={t} i={i} />
        ))}
      </ScrollView>
    </View>
  );
}

/** A quick press, then the taste's page: a stamp's thud (down and back). */
function usePress() {
  const [v] = useState(() => new Animated.Value(0));
  const press = (then: () => void) => {
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 240, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    setTimeout(then, 150);
  };
  const style = { transform: [{ scale: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0.88, 1] }) }, { translateY: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 2, 0] }) }] };
  return { press, style };
}

const STAMP = 58;

function Stamp({ tag, i }: { tag: string; i: number }) {
  const { press, style } = usePress();
  const inset = 5;
  const dot = inset + 3;
  return (
    <Pressable onPress={() => press(() => open(tag))} accessibilityRole="link" accessibilityLabel={`${nameOf(tag)}. See places picked for this taste`} style={{ marginLeft: i ? -2 : 0 }}>
      <Animated.View style={[{ width: STAMP + 16, alignItems: 'center', gap: 5, transform: [{ rotate: `${TILT[i % TILT.length]}deg` }] }]}>
        <Animated.View style={[{ width: STAMP, height: STAMP }, style]}>
          <Svg width={STAMP} height={STAMP} style={{ position: 'absolute' }}>
            <Path d={perforatedPath(STAMP - 2, STAMP - 2, 2.6)} transform="translate(1,1)" fill={colors.card} stroke={colors.ink} strokeOpacity={0.14} strokeWidth={0.75} />
            <Rect x={inset} y={inset} width={STAMP - 2 * inset} height={STAMP - 2 * inset} fill={colors.stampPaper} />
            <Rect x={dot} y={dot} width={STAMP - 2 * dot} height={STAMP - 2 * dot} fill="none" stroke={colors.card} strokeWidth={1} strokeDasharray="1.5 2.5" strokeLinecap="round" />
          </Svg>
          <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
            <TasteIcon tag={tag} size={28} color={colors.stampInk} strokeWidth={1.5} />
          </View>
        </Animated.View>
        <Text numberOfLines={1} style={{ fontFamily: fonts.sansSemiBold, fontSize: 10, lineHeight: 13, letterSpacing: 0.8, color: colors.ink, textTransform: 'uppercase', maxWidth: STAMP + 14 }}>
          {nameOf(tag)}
        </Text>
      </Animated.View>
    </Pressable>
  );
}
