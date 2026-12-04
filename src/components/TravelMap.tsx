import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { appWidth, colors, fonts, GUTTER, radius } from '@/constants/theme';
import { positionOf, toMap } from '@/lib/geo';
import { compareMaps, placeKey, type MapPlace } from '@/lib/travelPlaces';
import { placeLabel } from '@/lib/trips';
import { WORLD_LAND_PATH, WORLD_VIEWBOX } from '@/lib/worldMap';
import { AccentTitle } from './AccentTitle';
import { ChevronIcon, CloseIcon, LockIcon } from './Icons';
import { WishStar } from './lists';
import { Text } from './Text';

const STAR = 'M12 1.5c.6 5.4 2.6 8.4 9.5 10.5-6.9 2.1-8.9 5.1-9.5 10.5-.6-5.4-2.6-8.4-9.5-10.5C9.4 9.9 11.4 6.9 12 1.5z';
const W = WORLD_VIEWBOX.width;
const H = WORLD_VIEWBOX.height;
// A taller frame than the world itself (extra sea above and below), so the map isn't a thin strip.
const ASPECT = 1.8;
const fullFor = (aspect: number) => ({ x: 0, y: (H - W / aspect) / 2, w: W, h: W / aspect });
const FULL = fullFor(1.2); // the sea is drawn this tall, enough for both frames

/**
 * The map's size in points: the card's inside width (the app column less the gutters and the card's 1pt borders) and
 * a height from the aspect ratio. Fixed numbers, never "100% wide" inside a scroll view, so the map can't be resized
 * by what's drawn on it (owner, Nov 2026: it squashed when switching Been / Want to go).
 */
const mapSize = (aspect: number) => {
  const width = Math.round(appWidth() - GUTTER * 2 - 2);
  return { width, height: Math.round(width / aspect) };
};

export type { MapPlace };
type Show = 'all' | 'been' | 'wish';
type Pin = { x: number; y: number; key: string; name: string; kind: 'been' | 'wish'; place: MapPlace };

/** The part of the world to show: just around your places (zoomed in), or everything. */
function frame(pins: Pin[], whole: boolean, aspect = ASPECT) {
  const full = fullFor(aspect);
  if (whole || pins.length === 0) return full;
  const xs = pins.map((p) => p.x);
  const ys = pins.map((p) => p.y);
  let w = Math.max(Math.max(...xs) - Math.min(...xs) + 70, 80); // room around the pins and labels; never closer than ~4.5×
  let h = Math.max(...ys) - Math.min(...ys) + 40;
  if (w / h < aspect) w = h * aspect;
  else h = w / aspect;
  if (w > W * 0.85) return full;
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  return { x: Math.min(W - w, Math.max(0, cx - w / 2)), y: Math.min(full.y + full.h - h, Math.max(full.y, cy - h / 2)), w, h };
}

/**
 * Where to write each place's name: to the right of its pin, or left, above or
 * below if that would overlap another name or pin. Names that don't fit anywhere
 * are left off (they're still listed under the map).
 */
function placeLabels(pins: Pin[], view: { x: number; y: number; w: number; h: number }, z: number) {
  const size = 10.5 / z;
  const gap = 10 / z;
  type Box = { x1: number; y1: number; x2: number; y2: number };
  const taken: Box[] = pins.map((p) => ({ x1: p.x - 6 / z, y1: p.y - 6 / z, x2: p.x + 6 / z, y2: p.y + 6 / z }));
  const hits = (b: Box) => taken.some((t) => b.x1 < t.x2 && b.x2 > t.x1 && b.y1 < t.y2 && b.y2 > t.y1);
  const inside = (b: Box) => b.x1 >= view.x + 2 / z && b.x2 <= view.x + view.w - 2 / z && b.y1 >= view.y + 2 / z && b.y2 <= view.y + view.h - 2 / z;
  const out: { pin: Pin; x: number; y: number; anchor: 'start' | 'end' | 'middle' }[] = [];
  // Places you've been first, so they get the best spots.
  for (const pin of [...pins].sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'been' ? -1 : 1))) {
    const w = pin.name.length * size * 0.56;
    const options = [
      { x: pin.x + gap, y: pin.y + size * 0.35, anchor: 'start' as const, box: { x1: pin.x + gap, x2: pin.x + gap + w } },
      { x: pin.x - gap, y: pin.y + size * 0.35, anchor: 'end' as const, box: { x1: pin.x - gap - w, x2: pin.x - gap } },
      { x: pin.x, y: pin.y - gap, anchor: 'middle' as const, box: { x1: pin.x - w / 2, x2: pin.x + w / 2 } },
      { x: pin.x, y: pin.y + gap + size * 0.7, anchor: 'middle' as const, box: { x1: pin.x - w / 2, x2: pin.x + w / 2 } },
    ];
    for (const o of options) {
      const b = { ...o.box, y1: o.y - size * 0.8, y2: o.y + size * 0.2 };
      if (inside(b) && !hits(b)) {
        taken.push(b);
        out.push({ pin, x: o.x, y: o.y, anchor: o.anchor });
        break;
      }
    }
  }
  return out;
}

function toPins(list: MapPlace[], kind: Pin['kind']): Pin[] {
  return list.flatMap((p) => {
    const pos = positionOf(p);
    return pos ? [{ ...toMap(pos), key: kind + placeLabel(p), name: p.name, kind, place: p }] : [];
  });
}

/** The map itself: sea, land, your pins and (optionally) their names. */
function MapCanvas({
  pins,
  view,
  size,
  labels,
  description,
  onPin,
  selected,
  marks,
}: {
  pins: Pin[];
  view: { x: number; y: number; w: number; h: number };
  size: { width: number; height: number };
  labels: boolean;
  description: string;
  /** Tap a pin (the full map): its small card shows under the map. */
  onPin?: (pin: Pin) => void;
  selected?: string | null;
  /** Comparing with yours: "both" (you've both been) or "list" (on your Want to go). */
  marks?: Map<string, 'both' | 'list'>;
}) {
  const z = W / view.w; // how far we're zoomed in; pins and labels keep the same size on screen
  return (
    <View accessible={!onPin} accessibilityRole={onPin ? undefined : 'image'} accessibilityLabel={onPin ? undefined : description} style={size}>
      <Svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} width={size.width} height={size.height}>
        <Defs>
          <LinearGradient id="tm-sea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.card} />
            <Stop offset="1" stopColor={colors.bg} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y={FULL.y} width={W} height={FULL.h} fill="url(#tm-sea)" />
        <Path d={WORLD_LAND_PATH} fill={colors.mapLand} fillOpacity={0.62} stroke={colors.card} strokeWidth={0.5 / z} strokeLinejoin="round" />
        {pins.map((p) => {
          const mark = p.kind === 'been' ? marks?.get(placeKey(p.place)) : undefined;
          const on = selected === p.key;
          return (
            <G key={p.key} transform={`translate(${p.x} ${p.y}) scale(${1 / z})`}>
              {(on || mark) && <Circle r={on ? 11 : 9.5} fill="none" stroke={on ? colors.ink : mark === 'both' ? colors.olive : colors.accentDeep} strokeWidth={on ? 2 : 1.8} />}
              {p.kind === 'wish' ? (
                <>
                  <Circle r={9} fill={colors.olive} opacity={0.14} />
                  <Path d={STAR} transform="scale(0.62) translate(-12 -12)" fill={colors.olive} stroke={colors.card} strokeWidth={1.4} />
                </>
              ) : (
                <>
                  <Circle r={9} fill={colors.accent} opacity={0.16} />
                  <Circle r={4.4} fill={colors.accent} stroke={colors.card} strokeWidth={1.6} />
                </>
              )}
            </G>
          );
        })}
        {labels &&
          placeLabels(pins, view, z).map(({ pin, x, y, anchor }) => {
            const props = { x, y, fontSize: 10.5 / z, fontFamily: fonts.sansSemiBold, textAnchor: anchor };
            return (
              <G key={'l' + pin.key}>
                <SvgText {...props} stroke={colors.card} strokeWidth={3 / z} strokeLinejoin="round" fill={colors.card}>
                  {pin.name}
                </SvgText>
                <SvgText {...props} fill={pin.kind === 'wish' ? colors.olive : colors.ink}>
                  {pin.name}
                </SvgText>
              </G>
            );
          })}
      </Svg>
      {/* Tap targets over each pin (the app's own buttons, the same on phones and the web), bigger than the pins. */}
      {onPin &&
        pins.map((p) => (
          <Pressable
            key={'t' + p.key}
            onPress={() => onPin(p)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`${p.place.name}${p.place.country && p.place.country !== p.place.name ? `, ${p.place.country}` : ''}, ${p.kind === 'wish' ? 'want to go' : 'been'}`}
            style={{ position: 'absolute', left: ((p.x - view.x) / view.w) * size.width - 16, top: ((p.y - view.y) / view.h) * size.height - 16, width: 32, height: 32, borderRadius: 16 }}
          />
        ))}
    </View>
  );
}

const describe = (been: MapPlace[], wish: MapPlace[]) =>
  `World map. ${been.length ? `Been: ${been.map((p) => p.name).join(', ')}. ` : ''}${wish.length ? `Want to go: ${wish.map((p) => p.name).join(', ')}.` : ''}`.trim();

const cardStyle = {
  borderRadius: radius.xl,
  borderWidth: 1,
  borderColor: colors.line,
  overflow: 'hidden' as const,
  backgroundColor: colors.card,
};

/**
 * The travel map on a profile, the same on every profile (owner, 1 Dec 2026: "the same map on other users' profiles"):
 * a title ("Your travel map" / "Priya's travel map") with the countries on the right, a calm map of the whole world
 * (pins only), then a light key ("9 been · 7 want to go") and "Open map" (the full map, `href`). With nothing on it,
 * there's no map.
 */
export function TravelMapCard({ been, wish, title, countries, href }: { been: MapPlace[]; wish: MapPlace[]; title: string; countries: number; href: string | null }) {
  const pins = useMemo(() => [...toPins(wish, 'wish'), ...toPins(been, 'been')], [been, wish]);
  // Always the whole world, on every profile (owner, 1 Dec 2026: other people's maps zoomed in on their area, unlike yours).
  const view = frame(pins, true);
  if (!been.length && !wish.length) return null;
  return (
    <View style={{ marginHorizontal: GUTTER, marginTop: 26, gap: 10 }}>
      <MapTitle title={title} countries={countries} />
      <Pressable
        disabled={!href}
        onPress={() => href && router.push(href as never)}
        accessibilityRole={href ? 'button' : 'image'}
        accessibilityLabel={`${title}. ${describe(been, wish)}${href ? ' Opens the full map.' : ''}`}
        style={({ pressed }) => ({ gap: 10, opacity: pressed ? 0.9 : 1 })}
      >
        <View style={cardStyle}>
          <MapCanvas pins={pins} view={view} size={mapSize(ASPECT)} labels={false} description="" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 2 }}>
          {been.length > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent }} />
              <Text variant="tiny">{been.length} been</Text>
            </View>
          )}
          {wish.length > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <WishStar size={9} />
              <Text variant="tiny">{wish.length} want to go</Text>
            </View>
          )}
          <View style={{ flex: 1 }} />
          {!!href && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Text variant="tiny" style={{ color: colors.accentText, fontFamily: fonts.sansSemiBold }}>
                Open map
              </Text>
              <ChevronIcon color={colors.accentText} size={11} />
            </View>
          )}
        </View>
      </Pressable>
    </View>
  );
}

/** "Priya's travel map" with "11 countries" on the right. */
function MapTitle({ title, countries }: { title: string; countries: number }) {
  const [before] = title.split(/ map$/);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
      <AccentTitle before={before} accent="map" variant="heading" />
      {countries > 0 && (
        <Text variant="label" style={{ marginBottom: 4 }}>
          {countries} {countries === 1 ? 'country' : 'countries'}
        </Text>
      )}
    </View>
  );
}

/** Someone's map you can't see: one quiet locked line instead (owner, 1 Dec 2026). */
export function TravelMapLocked({ first, canFollow }: { first: string; canFollow: boolean }) {
  return (
    <View style={{ marginHorizontal: GUTTER, marginTop: 26, gap: 8 }}>
      <MapTitle title={`${first}’s travel map`} countries={0} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 14, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card }}>
        <LockIcon color={colors.muted} size={14} />
        <Text variant="small" style={{ flex: 1 }}>
          {first} shares their travel map with followers.{canFollow ? ' Follow to see it once they accept.' : ''}
        </Text>
      </View>
    </View>
  );
}

/**
 * The full travel map (its own screen): All / Been / Want to go, names on the pins,
 * pinch to zoom (on iPhone), "Whole world" / "Zoom to my places", and your places listed below.
 */
export function TravelMapFull({ been, wish, whose = null, mine = null }: { been: MapPlace[]; wish: MapPlace[]; /** Their first name, or null for your own map. */ whose?: string | null; /** Your places, to compare with theirs. */ mine?: { been: MapPlace[]; wish: MapPlace[] } | null }) {
  const [show, setShow] = useState<Show>('all');
  // Starts on the whole world, like the profile card; "Zoom in" frames the places.
  const [whole, setWhole] = useState(true);
  const [picked, setPicked] = useState<Pin | null>(null);
  const [comparing, setComparing] = useState(false);
  const compare = useMemo(() => (mine ? compareMaps({ been }, mine) : null), [been, mine]);
  const marks = useMemo(() => {
    if (!comparing || !compare) return undefined;
    const m = new Map<string, 'both' | 'list'>();
    for (const k of compare.onYourList) m.set(k, 'list');
    for (const k of compare.both) m.set(k, 'both');
    return m;
  }, [comparing, compare]);
  // The view is framed on all your places, whichever tab is on, so switching All / Been / Want to go only changes
  // which pins show: the map doesn't zoom, move or resize (owner, Nov 2026).
  const allPins = useMemo(() => [...toPins(wish, 'wish'), ...toPins(been, 'been')], [been, wish]);
  const pins = useMemo(() => allPins.filter((p) => show === 'all' || p.kind === show), [allPins, show]);
  const aspect = 1.55;
  const size = mapSize(aspect);
  const view = frame(allPins, whole, aspect);
  const zoomable = allPins.length > 0 && frame(allPins, false, aspect).w < W;

  return (
    <View style={{ gap: 14 }}>
      <View style={{ paddingHorizontal: GUTTER, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View accessibilityRole="tablist" accessibilityLabel="Show on the map" style={{ flexDirection: 'row', gap: 8, flex: 1, flexWrap: 'wrap' }}>
          {(
            [
              ['all', 'All'],
              ['been', `Been · ${been.length}`],
              ['wish', `Want to go · ${wish.length}`],
            ] as const
          ).map(([id, label]) => {
            const on = show === id;
            return (
              <Pressable
                key={id}
                onPress={() => setShow(id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={{ borderRadius: radius.pill, borderWidth: 1, borderColor: on ? colors.action : colors.line, backgroundColor: on ? colors.action : colors.card, paddingHorizontal: 14, paddingVertical: 7 }}
              >
                <Text style={{ fontFamily: fonts.sansMedium, fontSize: 13, color: on ? colors.onDark : colors.ink }}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        {zoomable && (
          <Pressable onPress={() => setWhole((w) => !w)} accessibilityRole="button" accessibilityLabel={whole ? 'Zoom to my places' : 'Show the whole world'} hitSlop={8}>
            <Text variant="link">{whole ? 'Zoom in' : 'Whole world'}</Text>
          </Pressable>
        )}
      </View>

      <View style={[cardStyle, { marginHorizontal: GUTTER }]}>
        {/* Pinch to zoom on iPhone (ScrollView zooming); the buttons above work everywhere. */}
        <ScrollView
          maximumZoomScale={5}
          minimumZoomScale={1}
          bouncesZoom
          centerContent
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          style={{ ...size, flexGrow: 0 }}
          contentContainerStyle={size}
        >
          <MapCanvas
            pins={pins}
            view={view}
            size={size}
            labels={pins.length <= 16}
            description={describe(show === 'wish' ? [] : been, show === 'been' ? [] : wish)}
            onPin={(p) => setPicked((cur) => (cur?.key === p.key ? null : p))}
            selected={picked && pins.some((p) => p.key === picked.key) ? picked.key : null}
            marks={marks}
          />
        </ScrollView>
      </View>
      {picked && pins.some((p) => p.key === picked.key) ? (
        <PinCard pin={picked} whose={whose} onClose={() => setPicked(null)} />
      ) : pins.length > 0 ? (
        // Only when there's something to tap (an empty map already says how to add places, under Been and Want to go).
        <Text variant="tiny" style={{ paddingHorizontal: GUTTER }}>
          Pinch the map to zoom in. Tap a pin, or a place below, to open it.
        </Text>
      ) : null}
      {!!compare && !!whose && been.length > 0 && (
        <View style={{ marginHorizontal: GUTTER, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text variant="strong" style={{ flex: 1 }}>
              Compare with my map
            </Text>
            <Switch value={comparing} onValueChange={setComparing} trackColor={{ true: colors.olive, false: colors.line }} thumbColor={colors.card} ios_backgroundColor={colors.line} accessibilityLabel="Compare with my map" />
          </View>
          {comparing && (
            <View style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 1.8, borderColor: colors.olive }} />
                <Text variant="small">{compare.both.length ? `You’ve both been to ${compare.both.length} ${compare.both.length === 1 ? 'place' : 'places'}` : 'No places you’ve both been yet'}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 1.8, borderColor: colors.accentDeep }} />
                <Text variant="small">
                  {compare.onYourList.length ? `${whose}’s been to ${compare.onYourList.length} ${compare.onYourList.length === 1 ? 'place' : 'places'} on your list` : `${whose} hasn’t been anywhere on your list yet`}
                </Text>
              </View>
            </View>
          )}
        </View>
      )}

      <View style={{ paddingHorizontal: GUTTER, gap: 14 }}>
        {show !== 'wish' && (
          <ChipRow title="Been" icon={<View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />} places={been} empty={whose ? `${whose} hasn’t shared a trip here yet.` : 'Add a trip and it’ll appear here.'} tone="been" />
        )}
        {show !== 'been' && <ChipRow title="Want to go" icon={<WishStar size={10} />} places={wish} empty={whose ? `${whose} keeps their Want to go to themselves, or hasn’t saved anywhere yet.` : 'Tap “Want to go” on any place page to add it here.'} tone="wish" />}
      </View>
    </View>
  );
}

/** The small card for a tapped pin: the place, whether it's been or want to go, and their trip or the place's page. */
function PinCard({ pin, whose, onClose }: { pin: Pin; whose: string | null; onClose: () => void }) {
  const { place } = pin;
  const trip = !!place.href && /trip\//.test(place.href);
  const link = place.href ? (trip ? (whose ? `See ${whose}’s trip →` : 'See your trip →') : `More about ${place.name} →`) : null;
  return (
    <View accessibilityLiveRegion="polite" style={{ marginHorizontal: GUTTER, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card }}>
      {pin.kind === 'wish' ? <WishStar size={16} /> : <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colors.accent, marginHorizontal: 2 }} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="strong" numberOfLines={1}>
          {place.name}
        </Text>
        <Text variant="tiny" numberOfLines={1}>
          {[place.country !== place.name ? place.country : null, pin.kind === 'wish' ? 'Want to go' : 'Been'].filter(Boolean).join(' · ')}
        </Text>
        {!!link && (
          <Pressable onPress={() => place.href && router.push(place.href as never)} accessibilityRole="link" hitSlop={6} style={{ marginTop: 2 }}>
            <Text variant="link">{link}</Text>
          </Pressable>
        )}
      </View>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10}>
        <CloseIcon color={colors.muted} size={16} />
      </Pressable>
    </View>
  );
}

function ChipRow({ title, icon, places, empty, tone }: { title: string; icon: React.ReactNode; places: MapPlace[]; empty: string; tone: 'been' | 'wish' }) {
  return (
    <View style={{ gap: 7 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {icon}
        <Text variant="label">{title}</Text>
      </View>
      {places.length === 0 ? (
        <Text variant="tiny">{empty}</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {places.map((p) => (
            <Pressable
              key={placeLabel(p)}
              disabled={!p.href}
              onPress={() => p.href && router.push(p.href as never)}
              accessibilityRole={p.href ? 'link' : 'text'}
              accessibilityLabel={placeLabel(p)}
              style={{
                borderRadius: radius.pill,
                paddingHorizontal: 12,
                paddingVertical: 5,
                backgroundColor: tone === 'wish' ? colors.sage + '40' : colors.card,
                borderWidth: tone === 'wish' ? 0 : 1,
                borderColor: colors.line,
              }}
            >
              <Text style={{ fontFamily: fonts.sansMedium, fontSize: 12, color: colors.ink }}>{p.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
