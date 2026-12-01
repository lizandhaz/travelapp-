import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { colors, fonts, GUTTER, radius } from '@/constants/theme';
import { TASTE_LABELS } from '@/lib/taste';
import { getTasteDesign, onTasteDesign, type TasteDesign } from '@/lib/tasteTrial';
import { perforatedPath } from './ScoreStamp';
import { TasteIcon } from './TasteIcons';
import { Text } from './Text';

/**
 * The taste section on a profile, made a little more fun (owner, 1 Dec 2026: "boring right now… editorial, warm and
 * travel-inspired, never cluttered or childish"). Three designs to compare (TEMPORARY, Settings → Try out): postage
 * stamps, luggage tags, or a passport page of ink stamps. Each taste opens its page (taste/[tag]) after a quick press:
 * a stamp's thud, a tag's swing. Up to eight tastes; stamps and tags scroll sideways, the passport wraps.
 */
const MAX = 8;
const nameOf = (t: string) => TASTE_LABELS[t] ?? t.charAt(0).toUpperCase() + t.slice(1);
const open = (t: string) => router.push({ pathname: '/taste/[tag]', params: { tag: t } });
/** A gentle, uneven tilt, the same for each position every time. */
const TILT = [-3, 2, -1.5, 3, -2.5, 1.5, -1, 2.5];

export function TasteSection({ label, tastes, design: forced }: { label: string; tastes: string[]; /** Show this design (the preview); otherwise the one chosen in Settings. */ design?: TasteDesign }) {
  const chosen = useTasteDesign();
  const design = forced ?? chosen;
  const shown = tastes.slice(0, MAX);
  if (!shown.length) return null;
  if (design === 'passport') return <Passport label={label} tastes={shown} />;
  return (
    <View style={{ marginTop: 26, gap: 8 }}>
      <Text variant="label" style={{ fontSize: 10, paddingHorizontal: GUTTER }}>
        {label}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 6, alignItems: 'center' }}>
        {shown.map((t, i) => (design === 'tags' ? <LuggageTag key={t} tag={t} i={i} /> : <Stamp key={t} tag={t} i={i} />))}
      </ScrollView>
    </View>
  );
}

function useTasteDesign(): TasteDesign {
  const [design, setDesign] = useState<TasteDesign>('stamps');
  useEffect(() => {
    let live = true;
    getTasteDesign().then((d) => live && setDesign(d));
    const off = onTasteDesign(setDesign);
    return () => {
      live = false;
      off();
    };
  }, []);
  return design;
}

/** A quick press, then the taste's page: a stamp's thud (down and back) or a tag's swing. */
function usePress(kind: 'thud' | 'swing' | 'ink') {
  const [v] = useState(() => new Animated.Value(0));
  const press = (then: () => void) => {
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: kind === 'swing' ? 380 : 240, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    setTimeout(then, kind === 'swing' ? 200 : 150);
  };
  const style =
    kind === 'swing'
      ? { transform: [{ rotate: v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: ['0deg', '-6deg', '4deg', '-2deg', '0deg'] }) }] }
      : kind === 'ink'
        ? { transform: [{ scale: v.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1, 1.14, 1] }) }], opacity: v.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1, 0.55, 1] }) }
        : { transform: [{ scale: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0.88, 1] }) }, { translateY: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 2, 0] }) }] };
  return { press, style };
}

// a) Postage stamps ---------------------------------------------------------------------------------------------

const STAMP = 58;

function Stamp({ tag, i }: { tag: string; i: number }) {
  const { press, style } = usePress('thud');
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

// b) Luggage tags ---------------------------------------------------------------------------------------------

const TAG_TONES = [
  { fill: colors.accentDeep, ink: colors.onDark },
  { fill: colors.sand, ink: colors.ink },
  { fill: colors.action, ink: colors.onDark },
];

function LuggageTag({ tag, i }: { tag: string; i: number }) {
  const { press, style } = usePress('swing');
  const name = nameOf(tag);
  const h = 40;
  // Room for the hole, the drawing and the name in spaced capitals (about 8.6 points a letter).
  const w = Math.round(56 + name.length * 8.6);
  const tone = TAG_TONES[i % TAG_TONES.length];
  // A tag pointing left, rounded on the right, with a punched hole and a loop of string.
  const d = `M14 0 H${w - 7} a7 7 0 0 1 7 7 V${h - 7} a7 7 0 0 1 -7 7 H14 L2 ${h / 2 + 5} a6 6 0 0 1 0 -10 Z`;
  return (
    <Pressable onPress={() => press(() => open(tag))} accessibilityRole="link" accessibilityLabel={`${name}. See places picked for this taste`} style={{ marginRight: 6 }}>
      <Animated.View style={[{ width: w + 14, height: h + 14, justifyContent: 'center', transform: [{ rotate: `${TILT[(i + 2) % TILT.length] * 0.9}deg` }] }, style]}>
        <Svg width={w + 14} height={h + 14} style={{ position: 'absolute' }}>
          <Path d="M1 4 C 6 10, 10 18, 18 27" fill="none" stroke={colors.muted} strokeWidth={1.1} strokeLinecap="round" />
          <Path d={d} transform="translate(12,7)" fill={tone.fill} />
          <Path d={d} transform="translate(12,7)" fill="none" stroke={tone.ink} strokeOpacity={0.35} strokeWidth={0.8} strokeDasharray="2 2.5" scale={1} />
          <Circle cx={12 + 12} cy={7 + h / 2} r={3.4} fill={colors.bg} stroke={tone.ink} strokeOpacity={0.4} strokeWidth={0.8} />
        </Svg>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingLeft: 12 + 22, paddingRight: 10 }}>
          <TasteIcon tag={tag} size={18} color={tone.ink} strokeWidth={1.7} />
          <Text numberOfLines={1} style={{ fontFamily: fonts.sansSemiBold, fontSize: 11, lineHeight: 14, letterSpacing: 1, color: tone.ink, textTransform: 'uppercase' }}>
            {name}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

// c) Passport page --------------------------------------------------------------------------------------------

function Passport({ label, tastes }: { label: string; tastes: string[] }) {
  return (
    <View style={{ marginHorizontal: GUTTER, marginTop: 26, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.cream, overflow: 'hidden' }}>
      {/* Fine wavy lines across the page, like the security print on a passport. */}
      <Svg width="100%" height="100%" style={{ position: 'absolute' }} preserveAspectRatio="none" viewBox="0 0 100 100">
        {[18, 34, 50, 66, 82].map((y) => (
          <Path key={y} d={`M0 ${y} C 15 ${y - 5}, 30 ${y + 5}, 50 ${y} S 85 ${y - 5}, 100 ${y}`} fill="none" stroke={colors.line} strokeWidth={0.35} opacity={0.8} />
        ))}
      </Svg>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingTop: 12 }}>
        <Text variant="label" style={{ fontSize: 10, color: colors.ink }}>
          {label} passport
        </Text>
        <Text style={{ fontFamily: fonts.displayItalic, fontSize: 12, color: colors.muted }}>Visas</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', paddingHorizontal: 8, paddingTop: 6, paddingBottom: 12 }}>
        {tastes.map((t, i) => (
          <InkStamp key={t} tag={t} i={i} />
        ))}
      </View>
    </View>
  );
}

function InkStamp({ tag, i }: { tag: string; i: number }) {
  const { press, style } = usePress('ink');
  const name = nameOf(tag);
  // Long words go on the wider oval stamps; otherwise every third one is oval, like a real page.
  const longest = Math.max(...name.split(' ').map((x) => x.length));
  const oval = longest > 7 || i % 3 === 1;
  const ink = i % 2 ? colors.olive : colors.accentDeep;
  const w = oval ? 90 : 74;
  const h = oval ? 62 : 74;
  const tilt = [-8, 6, -4, 9, -6, 4, -10, 7][i % 8];
  return (
    <Pressable onPress={() => press(() => open(tag))} accessibilityRole="link" accessibilityLabel={`${name}. See places picked for this taste`} style={{ marginHorizontal: -3, marginVertical: -2 }}>
      <Animated.View style={[{ width: w + 4, height: h + 6, alignItems: 'center', justifyContent: 'center', opacity: 0.85, transform: [{ rotate: `${tilt}deg` }] }, style]}>
        <Svg width={w} height={h} style={{ position: 'absolute' }}>
          {oval ? (
            <>
              <Ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 2} ry={h / 2 - 2} fill="none" stroke={ink} strokeWidth={2} strokeDasharray="38 2 14 1.5 22 2" />
              <Ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 6} ry={h / 2 - 6} fill="none" stroke={ink} strokeWidth={0.9} />
            </>
          ) : (
            <>
              <Circle cx={w / 2} cy={h / 2} r={w / 2 - 2} fill="none" stroke={ink} strokeWidth={2} strokeDasharray="34 2 18 1.5 26 2" />
              <Circle cx={w / 2} cy={h / 2} r={w / 2 - 6.5} fill="none" stroke={ink} strokeWidth={0.9} strokeDasharray="2 2" />
            </>
          )}
        </Svg>
        <TasteIcon tag={tag} size={oval ? 18 : 20} color={ink} strokeWidth={1.6} />
        <Text numberOfLines={2} style={{ marginTop: 3, maxWidth: w - 16, textAlign: 'center', fontFamily: fonts.sansBold, fontSize: longest > 8 ? 7 : 8, lineHeight: 10, letterSpacing: longest > 8 ? 0.7 : 1.1, color: ink, textTransform: 'uppercase' }}>
          {name}
        </Text>
      </Animated.View>
    </Pressable>
  );
}
