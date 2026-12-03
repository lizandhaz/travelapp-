import { router } from 'expo-router';
import { useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { colors, fonts } from '@/constants/theme';
import { TASTE_LABELS } from '@/lib/taste';
import { perforatedPath } from './ScoreStamp';
import { TasteIcon } from './TasteIcons';
import { Text } from './Text';

/**
 * One taste as a postage stamp (owner, 1 Dec 2026, and on destination pages since 3 Dec 2026): a small perforated stamp
 * like the score stamp, sage paper with a dotted inner line, an olive line drawing (TasteIcons.tsx) and the taste's name in
 * small capitals underneath, gently tilted. The one stamp used everywhere (profiles' "Your taste", destination pages), so
 * they always look the same. `size` "md" on profiles, "sm" on destination pages. `matched`: one of your own tastes, a
 * shade stronger with a small olive tick. Press = a quick "thud", then the taste's page (taste/[tag]).
 */
const SIZES = { md: 58, sm: 46 };
/** A gentle, uneven tilt, the same for each position every time. */
export const STAMP_TILT = [-3, 2, -1.5, 3, -2.5, 1.5, -1, 2.5];
export const tasteName = (t: string) => TASTE_LABELS[t] ?? t.charAt(0).toUpperCase() + t.slice(1);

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

export function TasteStamp({ tag, i = 0, size = 'md', matched = false }: { tag: string; i?: number; size?: keyof typeof SIZES; matched?: boolean }) {
  const { press, style } = usePress();
  const s = SIZES[size];
  const inset = size === 'sm' ? 4 : 5;
  const dot = inset + 3;
  const name = tasteName(tag);
  return (
    <Pressable
      onPress={() => press(() => router.push({ pathname: '/taste/[tag]', params: { tag } }))}
      accessibilityRole="link"
      accessibilityLabel={`${name}${matched ? ', one of your tastes' : ''}. See places picked for this taste`}
      style={{ marginLeft: i ? -2 : 0 }}
    >
      <View style={{ width: s + 16, alignItems: 'center', gap: size === 'sm' ? 4 : 5, transform: [{ rotate: `${STAMP_TILT[i % STAMP_TILT.length]}deg` }] }}>
        <Animated.View style={[{ width: s, height: s }, style]}>
          <Svg width={s} height={s} style={{ position: 'absolute' }}>
            <Path d={perforatedPath(s - 2, s - 2, size === 'sm' ? 2.2 : 2.6)} transform="translate(1,1)" fill={colors.card} stroke={colors.ink} strokeOpacity={0.14} strokeWidth={0.75} />
            <Rect x={inset} y={inset} width={s - 2 * inset} height={s - 2 * inset} fill={matched ? colors.stampPaperStrong : colors.stampPaper} />
            <Rect x={dot} y={dot} width={s - 2 * dot} height={s - 2 * dot} fill="none" stroke={colors.card} strokeWidth={1} strokeDasharray="1.5 2.5" strokeLinecap="round" />
          </Svg>
          <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
            <TasteIcon tag={tag} size={size === 'sm' ? 22 : 28} color={colors.stampInk} strokeWidth={1.5} />
          </View>
          {matched && (
            <View style={{ position: 'absolute', top: -4, right: -4, width: 15, height: 15, borderRadius: 8, backgroundColor: colors.action, borderWidth: 1.5, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={8} height={8} viewBox="0 0 8 8">
                <Path d="M1.3 4.2l1.8 1.8 3.6-3.8" stroke={colors.onDark} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </Svg>
            </View>
          )}
        </Animated.View>
        <Text numberOfLines={1} style={{ fontFamily: fonts.sansSemiBold, fontSize: size === 'sm' ? 9 : 10, lineHeight: size === 'sm' ? 12 : 13, letterSpacing: 0.8, color: colors.ink, textTransform: 'uppercase', maxWidth: s + 14 }}>
          {name}
        </Text>
      </View>
    </Pressable>
  );
}
