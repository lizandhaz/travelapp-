import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, fonts, GUTTER, radius, appWidth } from '@/constants/theme';
import { fitLines, fitWordSize } from '@/lib/fit';
import { positionOf, toMap } from '@/lib/geo';
import { WORLD_LAND_PATH, WORLD_VIEWBOX } from '@/lib/worldMap';
import { friendTripId } from '@/lib/friendTrips';
import type { PhotoName } from '@/lib/photos';
import { useReactions } from '@/lib/reactions';
import { getPlace, photoForPlaceName, type FeedItem } from '@/lib/sample';
import { personHref } from '@/lib/samplePeople';
import { Avatar } from './Avatar';
import { PhotoFill, Shade } from './Photo';
import { ScoreStamp } from './ScoreStamp';
import { Text } from './Text';
import { TripActions } from './TripActions';

/**
 * Three postcard designs for the friends feed (owner, Nov 2026: "keep the postcard idea… show me several options"),
 * switchable on Home while the owner chooses (lib/feedStyle.ts). All use the trip's own photo, else a photo of the
 * place, else the soft blush placeholder with the name; all keep Like / Comment / Save and "Their trip".
 *   A PhotoFrontPostcard: a big photo front (name, stamp, postmark), then who, one line of their words and actions.
 *   B FlipPostcard: the photo front; tap to turn it over to a real postcard back (words | stamp, postmark, stay).
 *   C PinboardGrid: smaller, slightly tilted postcards two by two; tap one for the whole trip.
 */

const idOf = (item: FeedItem) => item.id ?? friendTripId(item);
const quoteOf = (item: FeedItem) => (item.quote ? item.quote.replace(/^[“"]+|[”"]+$/g, '') : null);
/** The trip's photo, else the place's, else none. */
function photoOf(item: FeedItem): { photo: PhotoName | null; uri: string | null } {
  if (item.photoUri) return { photo: null, uri: item.photoUri };
  return { photo: item.photo ?? getPlace(item.slug)?.photo ?? photoForPlaceName(item.place), uri: null };
}
const openTrip = (item: FeedItem) => router.push(`/postcard/${idOf(item)}`);
const label = (item: FeedItem) => `${item.who}'s ${item.place} trip, ${item.month}${item.posted ? `, posted ${item.posted.toLowerCase()}` : ''}. ${item.score.toFixed(1)} out of 10`;

/** "Jun 2026" → ["JUN", "2026"]. */
function monthBits(month: string): [string, string] {
  const [m = '', y = ''] = month.trim().split(/\s+/);
  return [m.slice(0, 3).toUpperCase(), y];
}

/**
 * The month, clean and typographic (owner, Nov 2026: "I don't like the circle around the month"): "JUN 2026" in small,
 * widely spaced capitals, terracotta on cream, white on a photo. No border. `size` scales it a little.
 */
export function Postmark({ month, onPhoto = false, size = 50 }: { month: string; onPhoto?: boolean; size?: number }) {
  const [m, y] = monthBits(month);
  const fontSize = Math.max(10, Math.round(size * 0.24));
  return (
    <Text
      accessibilityLabel={month}
      style={{ fontFamily: fonts.sansSemiBold, fontSize, lineHeight: Math.round(fontSize * 1.3), letterSpacing: fontSize * 0.16, color: onPhoto ? colors.onDark : colors.accentText }}
    >
      {m} {y}
    </Text>
  );
}

/** The photo front: the photo (or blush with the name), the place in serif, the score stamp and the postmark. */
function Front({ item, width, height, hint, noPhoto = false, variant = 'swash', index = 0 }: { item: FeedItem; width: number; height: number; hint?: string; noPhoto?: boolean; variant?: NoPhotoFront; index?: number }) {
  const { photo, uri } = photoOf(item);
  const has = !noPhoto && !!(photo || uri);
  if (!has) {
    if (variant === 'words') return <WordsFront item={item} height={height} hint={hint} />;
    if (variant === 'map') return <MapFront item={item} width={width} height={height} hint={hint} />;
    if (variant === 'letters') return <LettersFront item={item} width={width} height={height} hint={hint} />;
    if (variant === 'colour') return <ColourFront item={item} width={width} height={height} hint={hint} index={index} />;
    return <TypeFront item={item} width={width} height={height} hint={hint} />;
  }
  const size = fitWordSize(item.place, width - 36 - 80, 40, 22);
  return (
    <View style={{ height, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.blushSoft }}>
      {has ? (
        <>
          <PhotoFill photo={photo} uri={uri} />
          <LinearGradient colors={['rgba(0,0,0,0.25)', 'transparent']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 90 }} />
          <Shade strength={0.6} />
        </>
      ) : (
        <LinearGradient colors={[colors.blushSoft, colors.champagneSoft]} style={{ position: 'absolute', inset: 0 }} />
      )}
      <View style={{ position: 'absolute', top: 18, left: 18 }}>
        <Postmark month={item.month} onPhoto={has} size={52} />
      </View>
      <View style={{ position: 'absolute', top: 12, right: 12 }}>
        <ScoreStamp score={item.score} size="md" label={`${item.score.toFixed(1)} out of 10`} />
      </View>
      <View style={{ position: 'absolute', left: 18, right: 18, bottom: 16 }}>
        <Text {...fitLines(item.place)} style={{ fontFamily: fonts.displayBold, fontSize: size, lineHeight: Math.round(size * 1.12), color: has ? colors.onDark : colors.ink }}>
          {item.place}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="label" style={{ color: has ? colors.onDark : colors.muted }}>
            {item.region}
          </Text>
          {!!hint && (
            <Text variant="tiny" style={{ color: has ? colors.onDark : colors.accentText, opacity: 0.9 }}>
              {hint}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

/**
 * The front of a postcard with no photo (owner, Nov 2026: "examples without photos too"): soft blush, the month and score
 * stamp at the top, and the place big in italic serif with a hand-drawn terracotta swash under it, then the region.
 */
function TypeFront({ item, width, height, hint }: { item: FeedItem; width: number; height: number; hint?: string }) {
  const size = fitWordSize(item.place, width - 48, 58, 26);
  return (
    <View style={{ height, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, padding: 20, justifyContent: 'space-between' }}>
      <LinearGradient colors={[colors.blushSoft, colors.champagneSoft]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ paddingTop: 4 }}>
          <Postmark month={item.month} size={52} />
        </View>
        <ScoreStamp score={item.score} size="md" label={`${item.score.toFixed(1)} out of 10`} />
      </View>
      <View>
        <Text {...fitLines(item.place)} style={{ fontFamily: fonts.displayItalic, fontSize: size, lineHeight: Math.round(size * 1.1), color: colors.ink }}>
          {item.place}
        </Text>
        <Svg width={Math.min(150, width * 0.45)} height={12} viewBox="0 0 100 10" preserveAspectRatio="none" style={{ marginTop: 2 }}>
          <Path d="M2 7 C 25 1, 55 1, 98 5" stroke={colors.accent} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        </Svg>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
          <Text variant="label">{item.region}</Text>
          {!!hint && (
            <Text variant="tiny" style={{ color: colors.accentText }}>
              {hint}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

/** The no-photo fronts being compared (owner, Nov 2026: "show me more examples"). */
export type NoPhotoFront = 'swash' | 'words' | 'map' | 'letters' | 'colour';

const Hint = ({ hint, onDark = false }: { hint?: string; onDark?: boolean }) =>
  hint ? (
    <Text variant="tiny" style={{ color: onDark ? colors.onDark : colors.accentText }}>
      {hint}
    </Text>
  ) : null;

/** 1. Words: their message is the front, big italic on cream lined paper, signed, with the month and stamp. */
function WordsFront({ item, height, hint }: { item: FeedItem; height: number; hint?: string }) {
  const quote = quoteOf(item);
  // No message: where they stayed, or the place itself.
  const words = quote ? `“${quote}”` : item.stayName ? `Stayed at ${item.stayName}.` : item.place;
  const fontSize = words.length > 70 ? 21 : words.length > 40 ? 24 : 28;
  return (
    <View style={{ height, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.line, padding: 20, justifyContent: 'space-between' }}>
      {/* Faint writing lines across the card */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 70, bottom: 56, justifyContent: 'space-evenly' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={{ height: 1, backgroundColor: colors.line, opacity: 0.55 }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ paddingTop: 4 }}>
          <Postmark month={item.month} size={52} />
        </View>
        <ScoreStamp score={item.score} size="md" label={`${item.score.toFixed(1)} out of 10`} />
      </View>
      <Text numberOfLines={5} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontFamily: fonts.displayItalic, fontSize, lineHeight: Math.round(fontSize * 1.3), color: colors.ink }}>
        {words}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View>
          <Text style={{ fontFamily: fonts.displayItalic, fontSize: 17, color: colors.accentText }}>— {item.who}</Text>
          <Text variant="label" style={{ marginTop: 2 }}>
            {item.place}, {item.region}
          </Text>
        </View>
        <Hint hint={hint} />
      </View>
    </View>
  );
}

/** 2. Map: a muted map around the place with a terracotta pin, and the place's name. */
function MapFront({ item, width, height, hint }: { item: FeedItem; width: number; height: number; hint?: string }) {
  const pos = positionOf({ name: item.place, country: item.country ?? item.region.split(',').pop()?.trim() ?? '' });
  const pt = pos ? toMap(pos) : { x: WORLD_VIEWBOX.width / 2, y: WORLD_VIEWBOX.height / 2 };
  // Zoomed to the region around the place (a fifth of the world across), kept inside the map.
  const vw = 100;
  const vh = vw * (height / width);
  const vx = Math.min(Math.max(pt.x - vw / 2, 0), WORLD_VIEWBOX.width - vw);
  const vy = Math.min(Math.max(pt.y - vh * 0.42, -10), WORLD_VIEWBOX.height - vh + 10);
  return (
    <View style={{ height, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.skySoft, borderWidth: 1, borderColor: colors.line }}>
      <Svg width={width} height={height} viewBox={`${vx} ${vy} ${vw} ${vh}`} preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0 }}>
        <Path d={WORLD_LAND_PATH} fill={colors.cream} stroke={colors.line} strokeWidth={0.25} />
        {pos && (
          <>
            <Circle cx={pt.x} cy={pt.y} r={2.6} fill={colors.accent} opacity={0.18} />
            <Circle cx={pt.x} cy={pt.y} r={1.2} fill={colors.accent} stroke={colors.bg} strokeWidth={0.45} />
          </>
        )}
      </Svg>
      <View style={{ position: 'absolute', top: 16, left: 18 }}>
        <Postmark month={item.month} size={52} />
      </View>
      <View style={{ position: 'absolute', top: 12, right: 12 }}>
        <ScoreStamp score={item.score} size="md" label={`${item.score.toFixed(1)} out of 10`} />
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 30, paddingBottom: 16 }}>
        <LinearGradient colors={['rgba(231,234,235,0)', colors.skySoft]} style={{ position: 'absolute', inset: 0 }} />
        <Text {...fitLines(item.place)} style={{ fontFamily: fonts.displayBold, fontSize: fitWordSize(item.place, width - 40, 38, 22), color: colors.ink }}>
          {item.place}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="label">{item.region}</Text>
          <Hint hint={hint} />
        </View>
      </View>
    </View>
  );
}

/** 3. Big letters: the place in huge capitals across the card, like a vintage postcard (without "Greetings from"). */
function LettersFront({ item, width, height, hint }: { item: FeedItem; width: number; height: number; hint?: string }) {
  const name = item.place.toUpperCase();
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
  // Bold serif capitals are wide (wider still on iPhone): about one em a letter keeps a word on one line.
  const size = Math.max(26, Math.min(78, Math.floor((width - 44) / (longest * 1.0))));
  return (
    <View style={{ height, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, padding: 18, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ paddingTop: 4 }}>
          <Postmark month={item.month} size={52} />
        </View>
        <ScoreStamp score={item.score} size="md" label={`${item.score.toFixed(1)} out of 10`} />
      </View>
      <View style={{ alignItems: 'center' }}>
        <Text {...fitLines(item.place)} style={{ fontFamily: fonts.displayBold, fontSize: size, lineHeight: Math.round(size * 1.02), letterSpacing: 1, color: colors.olive, textAlign: 'center' }}>
          {name}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
          <View style={{ width: 28, height: 1.5, backgroundColor: colors.accent }} />
          <Text variant="label" style={{ color: colors.accentText }}>{item.region}</Text>
          <View style={{ width: 28, height: 1.5, backgroundColor: colors.accent }} />
        </View>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Hint hint={hint} />
      </View>
    </View>
  );
}

const BLOCKS = [colors.sage, colors.skyDeep, colors.accentDeep];

/** 4. Colour block: a solid soft colour (sage, sky or terracotta, card to card) with the place in white, and a cream strip. */
function ColourFront({ item, width, height, hint, index }: { item: FeedItem; width: number; height: number; hint?: string; index: number }) {
  const block = BLOCKS[index % BLOCKS.length];
  const size = fitWordSize(item.place, width - 40, 52, 24);
  return (
    <View style={{ height, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.line }}>
      <View style={{ flex: 1, backgroundColor: block, padding: 20, justifyContent: 'flex-end' }}>
        <Text {...fitLines(item.place)} style={{ fontFamily: fonts.displayBold, fontSize: size, lineHeight: Math.round(size * 1.08), color: colors.onDark }}>
          {item.place}
        </Text>
        <Text variant="label" style={{ color: colors.onDark, opacity: 0.9, marginTop: 2 }}>
          {item.region}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12, gap: 12 }}>
        <Postmark month={item.month} size={48} />
        <Hint hint={hint} />
        <ScoreStamp score={item.score} size="sm" label={`${item.score.toFixed(1)} out of 10`} />
      </View>
    </View>
  );
}

/** Who posted it: their face and name (→ profile) and when. */
function Who({ item }: { item: FeedItem }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable disabled={!personHref(item.who)} onPress={() => router.push(personHref(item.who) as never)} accessibilityRole="link" accessibilityLabel={`${item.who}. Open their profile`} hitSlop={6}>
        <Avatar face={item.face} uri={item.faceUri} name={item.who} size={32} />
      </Pressable>
      <Text numberOfLines={1} style={{ flex: 1, fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.ink }}>
        {item.who}
        {!!item.posted && <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.muted }}> · {item.posted}</Text>}
      </Text>
    </View>
  );
}

const Actions = ({ item }: { item: FeedItem }) => <TripActions id={idOf(item)} who={item.who} place={item.place} slug={item.slug} country={item.country} />;

/** "Their trip →", and the stay when there is one. */
function TheirTrip({ item, hideStay = false }: { item: FeedItem; /** The card above already says where they stayed. */ hideStay?: boolean }) {
  const stay = hideStay ? null : item.stayName;
  return (
    <Pressable onPress={() => openTrip(item)} accessibilityRole="link" accessibilityLabel={`${item.who}'s whole trip`} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {!!stay && (
        <Text variant="tiny" numberOfLines={1} style={{ flex: 1 }}>
          Stayed at <Text variant="tiny" style={{ color: colors.ink, fontFamily: fonts.sansSemiBold }}>{stay}</Text>
        </Text>
      )}
      <Text variant="small" style={{ color: colors.accentText, fontFamily: fonts.sansSemiBold, marginLeft: stay ? 0 : 'auto' }}>
        Their trip →
      </Text>
    </Pressable>
  );
}

// ─────────────────────────────── A. Photo-front postcard ───────────────────────────────

export function PhotoFrontPostcard({ item }: { item: FeedItem }) {
  const width = appWidth() - GUTTER * 2;
  const quote = quoteOf(item);
  return (
    <View style={{ gap: 12 }}>
      <Pressable onPress={() => openTrip(item)} accessibilityRole="link" accessibilityLabel={`${label(item)}. Open their postcard`} style={({ pressed }) => ({ opacity: pressed ? 0.93 : 1 })}>
        <Front item={item} width={width} height={Math.round(Math.min(420, width * 0.95))} />
      </Pressable>
      <View style={{ gap: 8, paddingHorizontal: 2 }}>
        <Who item={item} />
        {!!quote && (
          <Text numberOfLines={2} style={{ fontFamily: fonts.displayItalic, fontSize: 17, lineHeight: 23, color: colors.ink }}>
            “{quote}”
          </Text>
        )}
        <TheirTrip item={item} />
        <Actions item={item} />
      </View>
    </View>
  );
}

// ─────────────────────────────── B. Flip postcard ───────────────────────────────

export function FlipPostcard({ item, noPhoto = false, variant = 'swash', index = 0 }: { item: FeedItem; /** Preview: show it as it looks without a photo. */ noPhoto?: boolean; /** Which no-photo front (being compared). */ variant?: NoPhotoFront; index?: number }) {
  const width = appWidth() - GUTTER * 2;
  const height = Math.round(Math.min(380, width * 0.86));
  const [turn] = useState(() => new Animated.Value(0));
  const [back, setBack] = useState(false);
  const quote = quoteOf(item);
  const flip = () => {
    setBack(!back);
    Animated.timing(turn, { toValue: back ? 0 : 1, duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
  };
  const front = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const rear = turn.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  const face = { position: 'absolute' as const, inset: 0, backfaceVisibility: 'hidden' as const };
  return (
    <View style={{ gap: 12 }}>
      <Pressable
        onPress={flip}
        accessibilityRole="button"
        accessibilityLabel={`${label(item)}. ${back ? 'Turn back to the photo' : 'Turn over to read it'}`}
        accessibilityState={{ expanded: back }}
        style={{ height }}
      >
        <Animated.View style={[face, { transform: [{ perspective: 1200 }, { rotateY: front }] }]} pointerEvents={back ? 'none' : 'auto'}>
          <Front item={item} width={width} height={height} hint="Tap to turn over ↻" noPhoto={noPhoto} variant={variant} index={index} />
        </Animated.View>
        <Animated.View style={[face, { transform: [{ perspective: 1200 }, { rotateY: rear }] }]} pointerEvents={back ? 'auto' : 'none'}>
          <PostcardBack item={item} quote={quote} height={height} />
        </Animated.View>
      </Pressable>
      <View style={{ gap: 8, paddingHorizontal: 2 }}>
        <Who item={item} />
        <Actions item={item} />
      </View>
    </View>
  );
}

/** The back of a real postcard: their words on the left, a thin line, then the stamp, postmark and stay on the right. */
function PostcardBack({ item, quote, height }: { item: FeedItem; quote: string | null; height: number }) {
  return (
    <View style={{ height, borderRadius: radius.lg, backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.line, padding: 16, flexDirection: 'row' }}>
      <View style={{ flex: 1.15, paddingRight: 14, justifyContent: 'space-between' }}>
        <Text variant="label" style={{ fontSize: 10 }}>
          {item.who} wrote
        </Text>
        <Text numberOfLines={8} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontFamily: fonts.displayItalic, fontSize: 17, lineHeight: 23, color: colors.ink, marginVertical: 8 }}>
          {quote ? `“${quote}”` : `${item.place}, ${item.month}.`}
        </Text>
        <Text variant="tiny" style={{ color: colors.accentText }}>
          Tap to turn back ↻
        </Text>
      </View>
      <View style={{ width: 1, backgroundColor: colors.line }} />
      <View style={{ flex: 1, paddingLeft: 14, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Postmark month={item.month} size={50} />
          <ScoreStamp score={item.score} size="md" label={`${item.score.toFixed(1)} out of 10`} />
        </View>
        <View style={{ gap: 2 }}>
          <Text numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: 18, lineHeight: 22, color: colors.ink }}>
            {item.place}
          </Text>
          <Text variant="label" style={{ fontSize: 10 }}>
            {item.region}
          </Text>
        </View>
        {!!item.stayName && (
          <View style={{ gap: 1, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8 }}>
            <Text variant="label" style={{ fontSize: 10 }}>
              Stayed at
            </Text>
            <Text variant="strong" numberOfLines={2} style={{ fontSize: 14, lineHeight: 18 }}>
              {item.stayName}
            </Text>
          </View>
        )}
        <Pressable onPress={() => openTrip(item)} accessibilityRole="link" accessibilityLabel={`${item.who}'s whole trip`} hitSlop={8}>
          <Text variant="small" style={{ color: colors.accentText, fontFamily: fonts.sansSemiBold }}>
            Their trip →
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

// ─────────────────────────────── C. Pinboard ───────────────────────────────

const TILTS = [-2.2, 1.6, 1.2, -1.8, -1, 2.2];

/** Postcards two by two, slightly tilted, like a pinboard; tap one for the whole trip (with like, comment and save). */
export function PinboardGrid({ items, noPhotos = false }: { items: FeedItem[]; /** Preview: show every card as it looks without a photo. */ noPhotos?: boolean }) {
  const w = Math.floor((appWidth() - GUTTER * 2 - 16) / 2);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, rowGap: 22, paddingTop: 4 }}>
      {items.map((item, i) => (
        <PinCard key={`${item.who}-${item.place}-${i}`} item={item} width={w} tilt={TILTS[i % TILTS.length]} noPhoto={noPhotos} />
      ))}
    </View>
  );
}

function PinCard({ item, width, tilt, noPhoto = false }: { item: FeedItem; width: number; tilt: number; noPhoto?: boolean }) {
  const { photo, uri } = photoOf(item);
  const has = !noPhoto && !!(photo || uri);
  const r = useReactions(idOf(item));
  const size = fitWordSize(item.place, width - 24, 20, 13);
  return (
    <Pressable
      onPress={() => openTrip(item)}
      accessibilityRole="link"
      accessibilityLabel={`${label(item)}. ${r.likes} likes. Open their postcard`}
      style={({ pressed }) => ({ width, transform: [{ rotate: `${tilt}deg` }, { scale: pressed ? 0.97 : 1 }] })}
    >
      {/* A white postcard border with a soft shadow, and a pin at the top */}
      <View style={{ backgroundColor: colors.bg, borderRadius: 8, padding: 6, paddingBottom: 8, borderWidth: 1, borderColor: colors.line, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 }}>
        {!has ? (
          <WrittenCard item={item} width={width} height={Math.round(width * 1.1)} />
        ) : (
        <View style={{ height: Math.round(width * 1.1), borderRadius: 4, overflow: 'hidden', backgroundColor: colors.blushSoft, justifyContent: 'flex-end' }}>
          {has ? (
            <>
              <PhotoFill photo={photo} uri={uri} />
              <Shade strength={0.55} />
            </>
          ) : (
            <LinearGradient colors={[colors.blushSoft, colors.champagneSoft]} style={{ position: 'absolute', inset: 0 }} />
          )}
          <View style={{ position: 'absolute', top: 6, right: 6 }}>
            <ScoreStamp score={item.score} size="sm" label={`${item.score.toFixed(1)} out of 10`} />
          </View>
          <Text {...fitLines(item.place)} style={{ fontFamily: fonts.displayBold, fontSize: size, lineHeight: Math.round(size * 1.15), color: has ? colors.onDark : colors.ink, padding: 9 }}>
            {item.place}
          </Text>
        </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 7 }}>
          <Avatar face={item.face} uri={item.faceUri} name={item.who} size={18} />
          <Text variant="tiny" numberOfLines={1} style={{ flex: 1, color: colors.ink }}>
            {item.who}
            {/* Without a photo the postmark already shows the month. */}
            {has ? ` · ${monthBits(item.month)[0].charAt(0) + monthBits(item.month)[0].slice(1).toLowerCase()} ${monthBits(item.month)[1]}` : ''}
          </Text>
          <Text variant="tiny" style={{ color: colors.accentDeep }}>♥ {r.likes}</Text>
        </View>
      </View>
      <View style={{ position: 'absolute', top: -5, alignSelf: 'center', width: 12, height: 12, borderRadius: 6, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.bg }} />
    </Pressable>
  );
}

/**
 * A pinboard postcard with no photo (owner, Nov 2026: "how would it look without a photo"): the written side of a
 * postcard on cream: the postmark and score stamp at the top, the place in italic serif, and a short line of their
 * words (or where they stayed), with faint writing lines underneath.
 */
function WrittenCard({ item, width, height }: { item: FeedItem; width: number; height: number }) {
  const quote = quoteOf(item);
  const big = width >= 250; // one big postcard a row (the feed post)
  const pad = big ? 22 : 10;
  const size = fitWordSize(item.place, width - pad * 2 - 8, big ? 44 : 22, 14);
  const narrow = width < 160; // small phones: two lines of words, no writing lines
  return (
    <View style={{ height, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.cream, padding: pad, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: 2 }}>
        <Postmark month={item.month} size={big ? 54 : 40} />
        <ScoreStamp score={item.score} size={big ? 'md' : 'sm'} label={`${item.score.toFixed(1)} out of 10`} />
      </View>
      <View style={{ gap: 6 }}>
        <View>
          <Text {...fitLines(item.place)} style={{ fontFamily: fonts.displayItalic, fontSize: size, lineHeight: Math.round(size * 1.15), color: colors.ink }}>
            {item.place}
          </Text>
          <Text variant="label" style={{ fontSize: big ? 11 : 9 }}>
            {item.region}
          </Text>
        </View>
        <View style={{ height: 1, backgroundColor: colors.line }} />
        <Text numberOfLines={big ? 5 : narrow ? 2 : 3} style={{ fontFamily: fonts.displayItalic, fontSize: big ? 19 : narrow ? 12 : 12.5, lineHeight: big ? 27 : narrow ? 16 : 17, color: colors.ink }}>
          {quote ? `“${quote}”` : item.stayName ? `Stayed at ${item.stayName}` : `${item.month}`}
        </Text>
      </View>
      {/* Faint lines, like the writing side of a postcard (not on small phones, where the words need the room) */}
      {!narrow && (
        <View style={{ gap: big ? 14 : 9 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {(big ? [0, 1, 2] : [0, 1]).map((i) => (
            <View key={i} style={{ height: 1, backgroundColor: colors.line, opacity: 0.6 }} />
          ))}
        </View>
      )}
    </View>
  );
}

// ─────────────────────────────── C. One postcard at a time (the chosen design) ───────────────────────────────

/**
 * The pinboard postcard, big and one at a time like a social post (owner, Nov 2026: "make these bigger and do one at a
 * time, like an Instagram post"): who posted it and where at the top; the postcard itself full width (a white border,
 * a pin, a slight tilt; the photo with the place, score stamp and month, or the written side on cream); then Like /
 * Comment / Save, "Liked by…" when we know, their words as a caption (name in bold, "more" for long ones), the stay
 * and "Their trip →", and when they posted it, small, at the end.
 */
export function PostcardPost({ item, index = 0, noPhoto = false }: { item: FeedItem; index?: number; noPhoto?: boolean }) {
  const width = appWidth() - GUTTER * 2;
  const inner = width - 16;
  const { photo, uri } = photoOf(item);
  const has = !noPhoto && !!(photo || uri);
  const height = Math.round(Math.min(520, inner * (has ? 1.12 : 1.02)));
  const r = useReactions(idOf(item));
  const [open, setOpen] = useState(false);
  const quote = quoteOf(item);
  const tilt = index % 2 ? 0.7 : -0.7;
  const long = !!quote && quote.length > 90;
  return (
    <View style={{ gap: 12 }}>
      {/* Who and where */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable disabled={!personHref(item.who)} onPress={() => router.push(personHref(item.who) as never)} accessibilityRole="link" accessibilityLabel={`${item.who}. Open their profile`} hitSlop={6}>
          <Avatar face={item.face} uri={item.faceUri} name={item.who} size={38} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.ink }}>
            {item.who}
          </Text>
          <Pressable onPress={() => router.push(`/place/${item.slug}`)} accessibilityRole="link" accessibilityLabel={`${item.place}, ${item.region}. Open ${item.place}`} hitSlop={4}>
            <Text variant="tiny" numberOfLines={1}>
              {item.place}, {item.region}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* The postcard */}
      <Pressable onPress={() => openTrip(item)} accessibilityRole="link" accessibilityLabel={`${label(item)}. Open their postcard`} style={({ pressed }) => ({ transform: [{ rotate: `${tilt}deg` }, { scale: pressed ? 0.985 : 1 }] })}>
        <View style={{ backgroundColor: colors.bg, borderRadius: 10, padding: 8, borderWidth: 1, borderColor: colors.line, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 }}>
          {has ? <Front item={item} width={inner} height={height} /> : <WrittenCard item={item} width={inner} height={height} />}
        </View>
        <View style={{ position: 'absolute', top: -7, alignSelf: 'center', width: 16, height: 16, borderRadius: 8, backgroundColor: colors.accent, borderWidth: 2.5, borderColor: colors.bg }} />
      </Pressable>

      {/* Like / Comment / Save */}
      <View style={{ paddingHorizontal: 2, gap: 8, marginTop: 2 }}>
        <Actions item={item} />
        {r.likers.length > 0 && (
          <Text variant="small" style={{ color: colors.ink }}>
            Liked by <Text variant="small" style={{ fontFamily: fonts.sansSemiBold, color: colors.ink }}>{r.likers[0]}</Text>
            {r.likes > 1 ? ` and ${r.likes - 1} ${r.likes - 1 === 1 ? 'other' : 'others'}` : ''}
          </Text>
        )}
        {/* Their words as a caption (only when there's a photo: the written card already shows them) */}
        {has && !!quote && (
          <Pressable onPress={() => setOpen(!open)} disabled={!long} accessibilityRole={long ? 'button' : 'text'} accessibilityLabel={`${item.who}: ${quote}`} accessibilityHint={long && !open ? 'Shows all of it' : undefined}>
            <Text numberOfLines={open ? undefined : 2} style={{ fontSize: 15, lineHeight: 21, color: colors.ink, fontFamily: fonts.sans }}>
              <Text style={{ fontFamily: fonts.sansSemiBold }}>{item.who} </Text>
              <Text style={{ fontFamily: fonts.displayItalic, fontSize: 16 }}>“{quote}”</Text>
            </Text>
            {long && !open && <Text variant="small">more</Text>}
          </Pressable>
        )}
        <TheirTrip item={item} hideStay={!has && !quote} />
        {!!item.posted && (
          <Text variant="tiny" style={{ marginTop: 2 }}>
            {item.posted}
          </Text>
        )}
      </View>
    </View>
  );
}
