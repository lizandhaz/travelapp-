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
import { getPlace, photoForPlaceName, type FeedItem } from '@/lib/sample';
import { personHref } from '@/lib/samplePeople';
import { Avatar } from './Avatar';
import { PhotoFill, Shade } from './Photo';
import { ScoreStamp } from './ScoreStamp';
import { Text } from './Text';
import { TripActions } from './TripActions';

/**
 * Friends' trips as postcards in the feed (owner, Nov 2026: chose the flip postcard from three designs, and the travel
 * map for trips without a photo). The front is the trip's own photo, else a photo of the place, else a travel map with
 * a pin; tap turns it over to a real postcard back. Like / Comment / Save and "Their trip" stay with each card.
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
function Front({ item, width, height, hint }: { item: FeedItem; width: number; height: number; hint?: string }) {
  const { photo, uri } = photoOf(item);
  const has = !!(photo || uri);
  // No photo of the trip or the place: a travel map with a pin (owner, Nov 2026: "I like the travel map the most").
  if (!has) return <MapFront item={item} width={width} height={height} hint={hint} />;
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

const Hint = ({ hint, onDark = false }: { hint?: string; onDark?: boolean }) =>
  hint ? (
    <Text variant="tiny" style={{ color: onDark ? colors.onDark : colors.accentText }}>
      {hint}
    </Text>
  ) : null;

/** The front without a photo: a muted travel map around the place with a terracotta pin, and the place's name. */
/**
 * A muted map of the area around a place with a terracotta pin, filling its parent (absolute). Used by the feed's
 * no-photo postcard front and the trip page's header.
 */
export function MapBackdrop({ place, country, width, height }: { place: string; country: string; width: number; height: number }) {
  const pos = positionOf({ name: place, country });
  const pt = pos ? toMap(pos) : { x: WORLD_VIEWBOX.width / 2, y: WORLD_VIEWBOX.height / 2 };
  // Zoomed to the region around the place (a fifth of the world across), kept inside the map.
  const vw = 100;
  const vh = vw * (height / width);
  const vx = Math.min(Math.max(pt.x - vw / 2, 0), WORLD_VIEWBOX.width - vw);
  const vy = Math.min(Math.max(pt.y - vh * 0.42, -10), WORLD_VIEWBOX.height - vh + 10);
  return (
    <Svg width={width} height={height} viewBox={`${vx} ${vy} ${vw} ${vh}`} preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, backgroundColor: colors.skySoft }}>
      <Path d={WORLD_LAND_PATH} fill={colors.cream} stroke={colors.line} strokeWidth={0.25} />
      {pos && (
        <>
          <Circle cx={pt.x} cy={pt.y} r={2.6} fill={colors.accent} opacity={0.18} />
          <Circle cx={pt.x} cy={pt.y} r={1.2} fill={colors.accent} stroke={colors.bg} strokeWidth={0.45} />
        </>
      )}
    </Svg>
  );
}

function MapFront({ item, width, height, hint }: { item: FeedItem; width: number; height: number; hint?: string }) {
  return (
    <View style={{ height, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.skySoft, borderWidth: 1, borderColor: colors.line }}>
      <MapBackdrop place={item.place} country={item.country ?? item.region.split(',').pop()?.trim() ?? ''} width={width} height={height} />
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

/**
 * A friend's trip as a postcard you tap to turn over. On their profile (`who={false}`, `link={false}`) it's the trip
 * itself, so it leaves out who posted it and the "Their trip →" link.
 */
export function FlipPostcard({ item, who = true, link = true }: { item: FeedItem; who?: boolean; link?: boolean }) {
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
          <Front item={item} width={width} height={height} hint="Tap to turn over ↻" />
        </Animated.View>
        <Animated.View style={[face, { transform: [{ perspective: 1200 }, { rotateY: rear }] }]} pointerEvents={back ? 'auto' : 'none'}>
          <PostcardBack item={item} quote={quote} height={height} link={link} />
        </Animated.View>
      </Pressable>
      <View style={{ gap: 8, paddingHorizontal: 2 }}>
        {who && <Who item={item} />}
        <Actions item={item} />
      </View>
    </View>
  );
}

/** The back of a real postcard: their words on the left, a thin line, then the stamp, postmark and stay on the right. */
function PostcardBack({ item, quote, height, link }: { item: FeedItem; quote: string | null; height: number; link: boolean }) {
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
        {link && (
          <Pressable onPress={() => openTrip(item)} accessibilityRole="link" accessibilityLabel={`${item.who}'s trip on their profile`} hitSlop={8}>
            <Text variant="small" style={{ color: colors.accentText, fontFamily: fonts.sansSemiBold }}>
              Their trip →
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
