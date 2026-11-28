import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';

import { colors, fonts, GUTTER, radius, appWidth } from '@/constants/theme';
import { fitLines, fitWordSize } from '@/lib/fit';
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

/** A round postmark with the month, faint, like ink on a real postcard. */
export function Postmark({ month, onPhoto = false, size = 58 }: { month: string; onPhoto?: boolean; size?: number }) {
  const [m, y] = monthBits(month);
  const ink = onPhoto ? 'rgba(250,247,240,0.9)' : colors.accentText;
  return (
    <View
      accessibilityLabel={month}
      style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1.5, borderColor: ink, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-10deg' }], opacity: onPhoto ? 1 : 0.8 }}
    >
      <View style={{ position: 'absolute', inset: 3, borderRadius: size / 2, borderWidth: 0.8, borderColor: ink }} />
      <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: size * 0.2, lineHeight: size * 0.24, letterSpacing: 1.2, color: ink }}>{m}</Text>
      <Text style={{ fontFamily: fonts.sans, fontSize: size * 0.16, lineHeight: size * 0.2, letterSpacing: 0.6, color: ink }}>{y}</Text>
    </View>
  );
}

/** The photo front: the photo (or blush with the name), the place in serif, the score stamp and the postmark. */
function Front({ item, width, height, hint }: { item: FeedItem; width: number; height: number; hint?: string }) {
  const { photo, uri } = photoOf(item);
  const has = !!(photo || uri);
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
      <View style={{ position: 'absolute', top: 14, left: 14 }}>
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
function TheirTrip({ item }: { item: FeedItem }) {
  return (
    <Pressable onPress={() => openTrip(item)} accessibilityRole="link" accessibilityLabel={`${item.who}'s whole trip`} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {!!item.stayName && (
        <Text variant="tiny" numberOfLines={1} style={{ flex: 1 }}>
          Stayed at <Text variant="tiny" style={{ color: colors.ink, fontFamily: fonts.sansSemiBold }}>{item.stayName}</Text>
        </Text>
      )}
      <Text variant="small" style={{ color: colors.accentText, fontFamily: fonts.sansSemiBold, marginLeft: item.stayName ? 0 : 'auto' }}>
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

export function FlipPostcard({ item }: { item: FeedItem }) {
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
  const size = fitWordSize(item.place, width - 28, 22, 14);
  const narrow = width < 160; // small phones: two lines of words, no writing lines
  return (
    <View style={{ height, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.cream, padding: 10, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Postmark month={item.month} size={40} />
        <ScoreStamp score={item.score} size="sm" label={`${item.score.toFixed(1)} out of 10`} />
      </View>
      <View style={{ gap: 6 }}>
        <View>
          <Text {...fitLines(item.place)} style={{ fontFamily: fonts.displayItalic, fontSize: size, lineHeight: Math.round(size * 1.15), color: colors.ink }}>
            {item.place}
          </Text>
          <Text variant="label" style={{ fontSize: 9 }}>
            {item.region}
          </Text>
        </View>
        <View style={{ height: 1, backgroundColor: colors.line }} />
        <Text numberOfLines={narrow ? 2 : 3} style={{ fontFamily: fonts.displayItalic, fontSize: narrow ? 12 : 12.5, lineHeight: narrow ? 16 : 17, color: colors.ink }}>
          {quote ? `“${quote}”` : item.stayName ? `Stayed at ${item.stayName}` : `${item.month}`}
        </Text>
      </View>
      {/* Faint lines, like the writing side of a postcard (not on small phones, where the words need the room) */}
      {!narrow && (
        <View style={{ gap: 9 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {[0, 1].map((i) => (
            <View key={i} style={{ height: 1, backgroundColor: colors.line, opacity: 0.6 }} />
          ))}
        </View>
      )}
    </View>
  );
}
