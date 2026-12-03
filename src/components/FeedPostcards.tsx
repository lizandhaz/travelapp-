import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, fonts, GUTTER, radius, appWidth } from '@/constants/theme';
import { positionOf, toMap } from '@/lib/geo';
import { WORLD_LAND_PATH, WORLD_VIEWBOX } from '@/lib/worldMap';
import { friendTripId, getTrip } from '@/lib/friendTrips';
import { fitTitle, postcardPlace } from '@/lib/postcardPlace';
import type { PhotoName } from '@/lib/photos';
import { getPlace, photoForPlaceName, type FeedItem } from '@/lib/sample';
import { personHref } from '@/lib/samplePeople';
import { Avatar } from './Avatar';
import { PhotoFill, Shade } from './Photo';
import { ScoreStamp } from './ScoreStamp';
import { Text } from './Text';
import { TripActions } from './TripActions';

/**
 * Friends' trips as postcards (owner, Nov 2026: chose the flip postcard from three designs; 1 Dec 2026: "everything
 * about a friend's trip should fit on the postcard"). The front is the trip's own photo, else a photo of the place,
 * else a travel map with a pin, with the place, its country and the month. Tapping turns it over to the back: their
 * message, where they stayed, where they ate (two at most) and one tip, laid out to suit how much there is. A trip with
 * nothing for the back doesn't turn over.
 */

export const idOf = (item: FeedItem) => item.id ?? friendTripId(item);
const quoteOf = (item: FeedItem) => (item.quote ? item.quote.trim().replace(/^[“"]+|[”"]+$/g, '').trim() || null : null);

/** What goes on the back. Example posts take their restaurants and tip from the friend's sample trip. */
export type BackInfo = { message: string | null; stay: string | null; eats: string[]; tip: string | null };
/** `stay: false` leaves the stay off the back (the feed shows it in the post's header). */
export function backOf(item: FeedItem, { stay = true }: { stay?: boolean } = {}): BackInfo {
  const sample = item.eats === undefined || item.tip === undefined ? getTrip(item.who, item.slug) : null;
  return {
    message: quoteOf(item),
    stay: (stay && item.stayName?.trim()) || null,
    eats: (item.eats ?? sample?.eats.map((e) => e.name) ?? []).filter(Boolean).slice(0, 2),
    tip: (item.tip !== undefined ? item.tip : (sample?.tips[0]?.tip ?? null))?.trim() || null,
  };
}
export const hasBack = (b: BackInfo) => !!(b.message || b.stay || b.eats.length || b.tip);
/** The trip's photo, else the place's, else none. */
/** Whether a postcard's front is a photo (the trip's or the place's), not the map. */
export function hasPhotoFront(item: FeedItem): boolean {
  const { photo, uri } = photoOf(item);
  return !!(photo || uri);
}

function photoOf(item: FeedItem): { photo: PhotoName | null; uri: string | null } {
  if (item.photoUri) return { photo: null, uri: item.photoUri };
  return { photo: item.photo ?? getPlace(item.slug)?.photo ?? photoForPlaceName(item.place), uri: null };
}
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

/**
 * The photo front: the photo, the month at the top, and at the bottom the place in big serif with its country as a
 * small spaced label (lib/postcardPlace.ts: place first, never the same name twice). No photo of the trip or the place:
 * a travel map with a pin (owner, Nov 2026). `compact` is the small size for a profile's grid of trips. `stamp={false}`
 * leaves out the score stamp. `stampPx` is the feed's bigger stamp, stuck on the photo's top right corner, inset a
 * little, tilted 1.5° with a soft shadow (owner, 3 Dec 2026: "like a real stamp stuck on a postcard"). `onPlace` makes
 * the place's name open its page.
 */
export function PostcardFront({ item, width, height, hint, compact = false, stamp = true, stampPx, onPlace }: { item: FeedItem; width: number; height: number; hint?: string; compact?: boolean; stamp?: boolean; stampPx?: number; onPlace?: () => void }) {
  const { photo, uri } = photoOf(item);
  const onMap = !(photo || uri);
  const pad = compact ? 12 : 18;
  const { title, label } = postcardPlace(item);
  // The stamp sits at the top and the name at the bottom, so the name has the whole width.
  const size = compact ? fitTitle(title, width - pad * 2, 22, 13) : fitTitle(title, width - pad * 2, 40, 22);
  const ink = onMap ? colors.ink : colors.onDark;
  return (
    <View style={{ height, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: onMap ? colors.skySoft : colors.sand, borderWidth: onMap ? 1 : 0, borderColor: colors.line }}>
      {onMap ? (
        <MapBackdrop place={item.place} country={label ?? title} width={width} height={height} />
      ) : (
        <>
          <PhotoFill photo={photo} uri={uri} />
          <LinearGradient colors={['rgba(0,0,0,0.25)', 'transparent']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: compact ? 64 : 90 }} />
          <Shade strength={0.6} />
        </>
      )}
      <View style={{ position: 'absolute', top: pad, left: pad }}>
        <Postmark month={item.month} onPhoto={!onMap} size={compact ? 40 : 52} />
      </View>
      {stamp &&
        (stampPx ? (
          <View style={{ position: 'absolute', top: 14, right: 14, transform: [{ rotate: '1.5deg' }] }}>
            <ScoreStamp score={item.score} px={stampPx} shadow={!onMap} label={`${item.who} gave it ${item.score.toFixed(1)}`} />
          </View>
        ) : (
          <View style={{ position: 'absolute', top: compact ? 8 : 12, right: compact ? 8 : 12 }}>
            <ScoreStamp score={item.score} size={compact ? 'sm' : 'md'} label={`${item.score.toFixed(1)} out of 10`} />
          </View>
        ))}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: pad, paddingTop: onMap ? 30 : 0, paddingBottom: compact ? 11 : 16 }}>
        {onMap && <LinearGradient colors={['rgba(231,234,235,0)', colors.skySoft]} style={{ position: 'absolute', inset: 0 }} />}
        <Pressable disabled={!onPlace} onPress={onPlace} accessibilityRole={onPlace ? 'link' : 'text'} accessibilityLabel={onPlace ? `${title}. Open its page` : undefined} hitSlop={6} style={{ alignSelf: 'flex-start', maxWidth: '100%' }}>
          <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontFamily: fonts.displayBold, fontSize: size, lineHeight: Math.round(size * 1.12), color: ink }}>
            {title}
          </Text>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: label ? 2 : 0 }}>
          {label ? (
            <Text variant="label" numberOfLines={1} style={{ color: ink, flexShrink: 1, ...(compact && { fontSize: 9, letterSpacing: 1.2 }) }}>
              {label}
            </Text>
          ) : (
            <View />
          )}
          {!!hint && (
            <Text variant="tiny" style={{ color: onMap ? colors.accentText : colors.onDark, opacity: 0.9 }}>
              {hint}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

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

/** Who posted it: their face and name (→ profile) and when. */
function Who({ item, profile }: { item: FeedItem; profile?: Href | null }) {
  const href = profile ?? (personHref(item.who) as Href | null);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable disabled={!href} onPress={() => href && router.push(href)} accessibilityRole="link" accessibilityLabel={`${item.who}. Open their profile`} hitSlop={6}>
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
 * A friend's trip as a postcard you tap to turn over, with who posted it and Like / Comment / Save under it (a friend's
 * trip page). `profile` is where the face goes for a real person (sample friends are found by name).
 */
export function FlipPostcard({ item, profile, hint = true }: { item: FeedItem; profile?: Href | null; hint?: boolean }) {
  const width = appWidth() - GUTTER * 2;
  const height = Math.round(Math.min(380, width * 0.86));
  return (
    <View style={{ gap: 12 }}>
      <FlipCard item={item} width={width} height={height} hint={hint} onPlace={item.slug ? () => router.push(`/place/${item.slug}`) : undefined} />
      <View style={{ gap: 8, paddingHorizontal: 2 }}>
        <Who item={item} profile={profile} />
        <Actions item={item} />
      </View>
    </View>
  );
}

/**
 * The postcard that turns over (owner, 1 Dec 2026: tapping it only flips it). Front and back share one fixed box, so it
 * never changes size. With nothing for the back it's just the front: no flip, no "Tap to turn over".
 */
export function FlipCard({ item, width, height, hint = true, stamp = true, stampPx, onPlace, stay = true, compact = false }: { item: FeedItem; width: number; height: number; hint?: boolean; stamp?: boolean; /** The feed's bigger stamp on the photo (PostcardFront). */ stampPx?: number; onPlace?: () => void; /** False when the stay is shown elsewhere (the feed's header). */ stay?: boolean; /** A small tile in a profile's grid. */ compact?: boolean }) {
  const [turn] = useState(() => new Animated.Value(0));
  const [back, setBack] = useState(false);
  const info = backOf(item, { stay });
  if (!hasBack(info)) {
    return (
      <View style={{ height, width }} accessible={!onPlace} accessibilityLabel={label(item)}>
        <PostcardFront item={item} width={width} height={height} stamp={stamp} stampPx={stampPx} onPlace={onPlace} compact={compact} />
      </View>
    );
  }
  const flip = () => {
    setBack(!back);
    Animated.timing(turn, { toValue: back ? 0 : 1, duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
  };
  const front = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const rear = turn.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  const face = { position: 'absolute' as const, inset: 0, backfaceVisibility: 'hidden' as const };
  return (
    <Pressable
      onPress={flip}
      accessibilityRole="button"
      accessibilityLabel={`${label(item)}. ${back ? 'Turn back to the photo' : 'Turn over to read it'}`}
      accessibilityState={{ expanded: back }}
      accessibilityActions={onPlace ? [{ name: 'activate' }, { name: 'openPlace', label: `Open ${postcardPlace(item).title}` }] : undefined}
      onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'openPlace' ? onPlace?.() : flip())}
      style={{ height, width }}
    >
      <Animated.View style={[face, { transform: [{ perspective: 1200 }, { rotateY: front }] }]} pointerEvents={back ? 'none' : 'box-none'}>
        <PostcardFront item={item} width={width} height={height} hint={hint ? 'Tap to turn over ↻' : undefined} stamp={stamp} stampPx={stampPx} onPlace={onPlace} compact={compact} />
      </Animated.View>
      <Animated.View style={[face, { transform: [{ perspective: 1200 }, { rotateY: rear }] }]} pointerEvents="none">
        <PostcardBack info={info} width={width} height={height} hint={hint} />
      </Animated.View>
    </Pressable>
  );
}

/** One thing on the back: a small spaced label over the words (`lines` 0 = all of it, for the tip). */
function Detail({ title, text, lines, centre }: { title: string; text: string; lines: number; centre: boolean }) {
  return (
    <View style={{ gap: 2, alignItems: centre ? 'center' : 'flex-start' }}>
      <Text variant="label" style={{ fontSize: 10, letterSpacing: 1.4 }}>
        {title}
      </Text>
      <Text numberOfLines={lines || undefined} style={{ fontFamily: fonts.sansSemiBold, fontSize: 14, lineHeight: 19, color: colors.ink, textAlign: centre ? 'center' : 'left' }}>
        {text}
      </Text>
    </View>
  );
}

/**
 * The back, laid out for what there is (owner, 1 Dec 2026: "balanced and intentional, not half empty"):
 * - a message and details on a wide card: two columns like a real postcard, the message on the left, a thin line, then
 *   Stayed at / Ate at (two at most) / Top tip (all of it) on the right, when they fit there;
 * - otherwise (small phones, beside a strip of photos, or a long tip): the message on top, a thin line, then the details
 *   ("STAYED AT  Le Sirenuse", one line each; the tip in full), so neither gets squeezed into a sliver;
 * - only a message: it sits centred, a little larger;
 * - only details: they sit centred in one column.
 * The message stops with "…" after as many lines as fit. Nothing here repeats the front or the post's header.
 */
function PostcardBack({ info, width, height, hint }: { info: BackInfo; width: number; height: number; hint: boolean }) {
  const small = width < 220;
  const pad = width < 300 ? 14 : 18;
  const foot = hint ? 22 : 0;
  // The tip is shown in full (owner, 1 Dec 2026: tips are 20 words at most, lib/tipLimit.ts); the hotel and restaurants
  // keep to a line or two, and the message gives up lines to make room.
  const details = [
    info.stay ? { title: 'Stayed at', text: info.stay, lines: 2 } : null,
    info.eats.length ? { title: 'Ate at', text: info.eats.join(' · '), lines: 2 } : null,
    // A small grid tile (a profile's columns, Saved) keeps the tip to two lines; everywhere else it's in full.
    info.tip ? { title: 'Top tip', text: info.tip, lines: small ? 2 : 0 } : null,
  ]
    .filter((d): d is { title: string; text: string; lines: number } => !!d)
    // …and two details at most (where they stayed and the tip first), so nothing is cut off.
    .filter((d, _, all) => !small || all.length < 3 || d.title !== 'Ate at');
  const both = !!info.message && details.length > 0;
  const room = height - pad * 2 - foot;
  // Roughly how many lines a piece of text takes in a column this wide (DM Sans is about half its size per letter).
  const linesIn = (text: string, w: number, size: number, cap: number) => Math.max(1, Math.min(cap || 99, Math.ceil((text.length * size * 0.53) / Math.max(40, w))));
  // Two columns only on a wide card, and only when the details fit down the right-hand side.
  const rightW = (width - pad * 2 - 29) / 2.15;
  const rightH = details.reduce((t, d) => t + 15 + 19 * linesIn(d.text, rightW, 14, d.lines), 0) + 14 * (details.length - 1);
  const wide = both && width >= 340 && rightH <= room;
  const stacked = both && !wide;
  const fullW = width - pad * 2;
  const stackH = details.reduce((t, d) => t + 20 * linesIn(`${d.title}   ${d.text}`, fullW, 13, d.title === 'Top tip' ? d.lines : d.title === 'Stayed at' ? 2 : 1), 0) + 6 * (details.length - 1) + 25;
  const msgSize = both ? (wide ? 16 : 15) : width < 300 ? 17 : 19;
  const msgLine = Math.round(msgSize * 1.38);
  const msgRoom = stacked ? room - stackH : room;
  const msgLines = Math.max(2, Math.min(both ? 9 : 7, Math.floor(msgRoom / msgLine)));
  const message = info.message && (
    <Text numberOfLines={msgLines} style={{ fontFamily: fonts.displayItalic, fontSize: msgSize, lineHeight: msgLine, color: colors.ink, textAlign: both ? 'left' : 'center' }}>
      “{info.message}”
    </Text>
  );
  return (
    <View style={{ height, width, overflow: 'hidden', borderRadius: radius.lg, backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.line, padding: pad, paddingBottom: pad + foot }}>
      {stacked ? (
        <View style={{ flex: 1, justifyContent: small ? 'flex-start' : 'center', gap: small ? 10 : 12 }}>
          {message}
          <View style={{ height: 1, backgroundColor: colors.line }} />
          <View style={{ gap: 6 }}>
            {details.map((d) => (
              <Text key={d.title} numberOfLines={d.title === 'Top tip' ? d.lines || undefined : d.title === 'Stayed at' ? 2 : 1} style={{ fontFamily: fonts.sansSemiBold, fontSize: 13, lineHeight: 20, color: colors.ink }}>
                <Text variant="label" style={{ fontSize: 9, letterSpacing: 1.3 }}>
                  {d.title.toUpperCase()}
                  {'  '}
                </Text>
                {d.text}
              </Text>
            ))}
          </View>
        </View>
      ) : wide ? (
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <View style={{ flex: 1.15, paddingRight: 14, justifyContent: 'center' }}>{message}</View>
          <View style={{ width: 1, backgroundColor: colors.line }} />
          <View style={{ flex: 1, paddingLeft: 14, justifyContent: 'center', gap: 14 }}>
            {details.map((d) => (
              <Detail key={d.title} {...d} centre={false} />
            ))}
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: width * 0.06, gap: 18 }}>
          {message}
          {details.map((d) => (
            <Detail key={d.title} {...d} centre />
          ))}
        </View>
      )}
      {hint && (
        <Text variant="tiny" style={{ position: 'absolute', left: pad, bottom: pad - 2, color: colors.accentText }}>
          Tap to turn back ↻
        </Text>
      )}
    </View>
  );
}
