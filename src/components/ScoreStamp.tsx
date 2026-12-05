import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { colors, fonts } from '@/constants/theme';
import { formatScore } from '@/lib/score';
import { Text } from './Text';

const SIZES = { sm: 44, md: 58, lg: 76, xl: 96 };

/** Outline of a postage stamp: a rectangle with half-circle bites along every edge. */
export function perforatedPath(w: number, h: number, r: number) {
  const across = Math.max(2, Math.round(w / (3 * r)));
  const down = Math.max(2, Math.round(h / (3 * r)));
  const xs = Array.from({ length: across }, (_, i) => ((i + 0.5) * w) / across);
  const ys = Array.from({ length: down }, (_, i) => ((i + 0.5) * h) / down);
  const bite = (x1: number, y1: number, x2: number, y2: number) => `L${x1},${y1} A${r},${r} 0 0 0 ${x2},${y2} `;
  let d = 'M0,0 ';
  xs.forEach((x) => (d += bite(x - r, 0, x + r, 0)));
  d += `L${w},0 `;
  ys.forEach((y) => (d += bite(w, y - r, w, y + r)));
  d += `L${w},${h} `;
  [...xs].reverse().forEach((x) => (d += bite(x + r, h, x - r, h)));
  d += `L0,${h} `;
  [...ys].reverse().forEach((y) => (d += bite(0, y + r, 0, y - r)));
  return d + 'Z';
}

/**
 * A score in a small perforated stamp: olive number on soft sage with a dotted inner line. Every score
 * looks the same (owner Nov 2026: "all light green"; stays used to be olive). Always one decimal place, out of 10.
 */
export function ScoreStamp({
  score,
  size = 'md',
  px,
  shadow = false,
  label,
}: {
  score: number;
  size?: keyof typeof SIZES;
  /** An exact size in points, instead of `size` (the feed's stamps, owner 3 Dec 2026). */
  px?: number;
  /** A soft shadow under the stamp's own outline, so it reads on any photo. */
  shadow?: boolean;
  /** Ignored: every stamp is sage now. Kept so stays can still say what they are. */
  tone?: 'stamp' | 'olive';
  label?: string;
}) {
  const s = px ?? SIZES[size];
  const inset = Math.max(4, s * 0.09);
  const shown = formatScore(score);
  const dot = inset + Math.max(2.5, s * 0.05);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${label ? label + ': ' : ''}${shown} out of 10`}
      style={{ width: s, height: s }}
    >
      <Svg width={shadow ? s + 4 : s} height={shadow ? s + 5 : s} style={{ position: 'absolute' }}>
        {shadow && (
          <>
            <Path d={perforatedPath(s - 2, s - 2, Math.max(2, s * 0.045))} transform="translate(2.5,4)" fill="#000" fillOpacity={0.1} />
            <Path d={perforatedPath(s - 2, s - 2, Math.max(2, s * 0.045))} transform="translate(1.5,2.5)" fill="#000" fillOpacity={0.14} />
          </>
        )}
        <Path d={perforatedPath(s - 2, s - 2, Math.max(2, s * 0.045))} transform="translate(1,1)" fill={colors.card} stroke={colors.ink} strokeOpacity={0.12} strokeWidth={0.75} />
        <Rect x={inset} y={inset} width={s - 2 * inset} height={s - 2 * inset} fill={colors.stampPaper} />
        <Rect x={dot} y={dot} width={s - 2 * dot} height={s - 2 * dot} fill="none" stroke={colors.card} strokeWidth={1} strokeDasharray="1.5 2.5" strokeLinecap="round" />
      </Svg>
      <View
        style={{
          position: 'absolute',
          left: inset,
          top: inset,
          right: inset,
          bottom: inset,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.display, fontSize: s * 0.36, color: colors.stampInk, fontVariant: ['tabular-nums'] }}>
          {shown}
        </Text>
      </View>
    </View>
  );
}
