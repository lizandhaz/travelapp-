import { router } from 'expo-router';
import { Fragment, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { appWidth, colors, fonts, GUTTER, radius } from '@/constants/theme';
import { tripPic, tripPlace, type FriendTrip } from '@/lib/friendTrips';
import type { FeedItem } from '@/lib/sample';
import { TASTE_LABELS } from '@/lib/taste';
import { AccentTitle } from './AccentTitle';
import { PostcardFront } from './FeedPostcards';
import { ChevronIcon } from './Icons';
import { Text } from './Text';
import { blockSize, byYear, gridBlocks, type GridBlock } from '@/lib/tripGrid';

/**
 * The pieces every profile shares (owner, Nov 2026: "everyone's profile the same as mine"): You
 * (app/(tabs)/profile.tsx) and a friend's profile (app/person/[who]/index.tsx) are built from these.
 */

/** Picture, name, a line under it, then followers and following (and requests, on yours) at the top. */
export function ProfileTop({
  picture,
  name,
  line,
  right,
  counts,
}: {
  picture: React.ReactNode;
  name: string;
  line: string;
  right?: React.ReactNode;
  counts: { label: string; n: number | undefined; onPress: () => void }[];
}) {
  return (
    <View style={{ paddingHorizontal: GUTTER, paddingTop: 20, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      {picture}
      <View style={{ flex: 1 }}>
        <Text variant="title" numberOfLines={1} style={{ fontSize: 28, lineHeight: 32 }}>
          {name}
        </Text>
        <Text variant="small" numberOfLines={1}>
          {line}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 2, marginTop: 6 }}>
          {counts.map((c) => (
            <Pressable key={c.label} onPress={c.onPress} accessibilityRole="link" accessibilityLabel={`${c.n ?? 0} ${c.n === 1 ? c.label.toLowerCase().replace(/s$/, '') : c.label.toLowerCase()}. Show them`} hitSlop={6}>
              <Text variant="small" style={{ color: colors.muted }}>
                <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.ink, fontVariant: ['tabular-nums'] }}>{c.n ?? '–'}</Text> {c.n === 1 ? c.label.toLowerCase().replace(/s$/, '') : c.label.toLowerCase()}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {right}
    </View>
  );
}

/**
 * Trips, countries and share of the world on one light line with thin dividers (owner, Nov 2026: the three coloured
 * boxes "look a bit generic"; "lighter and more editorial"). `onCountries` makes Countries and "% of the world"
 * tappable (You: opens the countries you've been to).
 */
export function ProfileStats({ trips, countries, onCountries }: { trips: number; countries: number; onCountries?: () => void }) {
  const hint = 'Shows the countries you’ve been to.';
  return (
    <View style={{ marginHorizontal: GUTTER, marginTop: 22, flexDirection: 'row', alignItems: 'stretch', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line, paddingVertical: 14 }}>
      <Stat label={trips === 1 ? 'Trip' : 'Trips'} value={trips} />
      <View style={{ width: 1, backgroundColor: colors.line }} />
      <Stat label={countries === 1 ? 'Country' : 'Countries'} value={countries} onPress={onCountries} a11y={`${countries} ${countries === 1 ? 'country' : 'countries'}. ${hint}`} />
      <View style={{ width: 1, backgroundColor: colors.line }} />
      <Stat label="Of the world" value={worldShare(countries)} onPress={onCountries} a11y={`${worldShare(countries)} of the world. ${hint}`} />
    </View>
  );
}

function Stat({ label, value, onPress, a11y }: { label: string; value: string | number; onPress?: () => void; a11y?: string }) {
  const style = { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, minHeight: 48, paddingHorizontal: 4 };
  // Small phones: tighter letters so "OF THE WORLD" stays on one line.
  const narrow = appWidth() < 360;
  const body = (
    <>
      <Text style={{ fontFamily: fonts.display, fontSize: 25, lineHeight: 30, color: colors.ink, fontVariant: ['tabular-nums'] }}>{value}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 1 }}>
        <Text variant="label" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontSize: narrow ? 9 : 10, letterSpacing: narrow ? 0.6 : 1.2, flexShrink: 1 }}>
          {label}
        </Text>
        {onPress && <ChevronIcon color={colors.muted} size={10} strokeWidth={2.4} />}
      </View>
    </>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} style={({ pressed }) => [style, { opacity: pressed ? 0.6 : 1 }]}>
      {body}
    </Pressable>
  ) : (
    <View style={style} accessible accessibilityLabel={`${value} ${label.toLowerCase()}`}>
      {body}
    </View>
  );
}

/** How much of the world: "2.6%" (one decimal under 10%), "12%". */
export function worldShare(countries: number): string {
  const pct = (countries / 195) * 100;
  return `${pct < 10 ? pct.toFixed(1).replace(/\.0$/, '') : Math.round(pct)}%`;
}

/** A small label, then pills on one neat line that slides sideways if there are many (never wrapping awkwardly). */
function PillRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 20, gap: 9 }}>
      <Text variant="label" style={{ paddingHorizontal: GUTTER }}>
        {label}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 8, alignItems: 'center' }}>
        {children}
      </ScrollView>
    </View>
  );
}

const pill = (pressed: boolean) => ({
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  height: 34,
  borderWidth: 1,
  borderColor: pressed ? colors.sage : colors.line,
  backgroundColor: pressed ? colors.sageSoft : colors.card,
  borderRadius: 999,
});

/**
 * "Your taste" / "Tom's taste": outline tags, each opening the places for that taste (owner, Nov 2026), on one
 * shared page (app/taste/[tag].tsx), scored for you. All the same height, on one line under the label.
 */
export function TasteTags({ label, tastes }: { label: string; tastes: string[] }) {
  if (!tastes.length) return null;
  return (
    <PillRow label={label}>
      {tastes.map((t) => {
        const name = TASTE_LABELS[t] ?? t;
        return (
          <Pressable
            key={t}
            onPress={() => router.push({ pathname: '/taste/[tag]', params: { tag: t } })}
            accessibilityRole="link"
            accessibilityLabel={`${name}. See places picked for this taste`}
            hitSlop={4}
            style={({ pressed }) => [pill(pressed), { gap: 3, paddingLeft: 14, paddingRight: 10 }]}
          >
            <Text variant="small" style={{ color: colors.ink }}>
              {name}
            </Text>
            <ChevronIcon color={colors.muted} size={11} strokeWidth={2.2} />
          </Pressable>
        );
      })}
    </PillRow>
  );
}

/**
 * "Hotels you love" on You (owner, Nov 2026): ♥ pills for the hotels you've loved (each opens its page when we have
 * one, else its place), then "Edit" to the Hotels you love page. Hidden until you've loved one.
 */
export function LovedHotelsRow({ hotels }: { hotels: { name: string; place: string; slug: string | null; custom: boolean }[] }) {
  if (!hotels.length) return null;
  return (
    <PillRow label="Hotels you love">
      {hotels.slice(0, 6).map((h) => (
        <Pressable
          key={`${h.name}|${h.place}`}
          disabled={!h.slug}
          onPress={() => h.slug && (h.custom ? router.push(`/place/${h.slug}`) : router.push({ pathname: '/stay/[slug]', params: { slug: h.slug, name: h.name } }))}
          accessibilityRole="link"
          accessibilityLabel={`${h.name}, ${h.place}`}
          hitSlop={4}
          style={({ pressed }) => [pill(pressed), { gap: 5, paddingHorizontal: 14, maxWidth: 240 }]}
        >
          <Text style={{ color: colors.accentDeep, fontSize: 12 }}>♥</Text>
          <Text variant="small" numberOfLines={1} style={{ color: colors.ink, flexShrink: 1 }}>
            {h.name}
          </Text>
        </Pressable>
      ))}
      <Pressable onPress={() => router.push('/hotels')} accessibilityRole="link" accessibilityLabel="Edit hotels you love" hitSlop={6} style={{ paddingHorizontal: 4 }}>
        <Text variant="link" style={{ fontSize: 13 }}>
          {hotels.length > 6 ? `+${hotels.length - 6} · Edit` : 'Edit'}
        </Text>
      </Pressable>
    </PillRow>
  );
}

type Order = 'newest' | 'oldest' | 'top';
const ORDERS: [Order, string][] = [
  ['newest', 'Newest'],
  ['oldest', 'Oldest'],
  ['top', 'Top rated'],
];

/** The size a trip's postcard is drawn at in the grid. `compact` = one of two columns. */
export type TripBox = { width: number; height: number; compact: boolean };

const GAP = 12;
/** How many trips are drawn at first, and how many more each time you near the end. */
const STEP = 12;

/**
 * Draws a long trip history a dozen at a time as you scroll, so a profile with 30+ trips doesn't ask for every photo
 * at once. Give `onScroll` to the page's <Screen> (with scrollEventThrottle) and `count` to <TripsSection>.
 */
export function useTripsWindow(total: number) {
  const [count, setCount] = useState(STEP);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    if (contentOffset.y + layoutMeasurement.height > contentSize.height - 900) setCount((c) => (c >= total ? c : c + STEP));
  };
  return { count, onScroll };
}

/**
 * "Your trips" / "Tom's trips" as a grid of photo postcards you scroll down through (owner, Nov 2026: no sideways
 * scrolling, "curated, not like a spreadsheet"): the first trip big across the page, the rest in two staggered columns
 * (lib/tripGrid.ts). One slim line of controls: "Newest ▾" beside the heading (Newest / Oldest / Top rated) and a row
 * of year chips when there's more than one year. By date with every year showing, trips sit under small year headings.
 * `render` draws one trip at the size it's given; `when` is a trip's sortable month ("2026-08"); `count` = how many to
 * draw so far (useTripsWindow).
 */
export function TripsSection<T>({
  title,
  trips,
  when,
  score,
  render,
  empty,
  count = Infinity,
}: {
  title: [string, string];
  trips: T[];
  when: (t: T) => string;
  score: (t: T) => number;
  render: (t: T, box: TripBox) => React.ReactNode;
  empty?: React.ReactNode;
  count?: number;
}) {
  const [order, setOrder] = useState<Order>('newest');
  const [year, setYear] = useState<string | null>(null);
  const years = useMemo(() => [...new Set(trips.map((t) => when(t).slice(0, 4)))].sort().reverse(), [trips, when]);
  const sections = useMemo(() => {
    const byDate = (a: T, b: T) => when(a).localeCompare(when(b));
    const sorted = [...trips].sort((a, b) => (order === 'top' ? score(b) - score(a) || byDate(b, a) : order === 'newest' ? byDate(b, a) : byDate(a, b)));
    const shown = year ? sorted.filter((t) => when(t).startsWith(year)) : sorted;
    // Year headings only when they help: by date, every year showing, more than one year.
    const groups = order !== 'top' && !year && years.length > 1 ? byYear(shown, (t) => when(t).slice(0, 4)) : [{ year: '', items: shown }];
    return groups.map((g, i) => ({ year: g.year, blocks: gridBlocks(g.items, i === 0) }));
  }, [trips, order, year, years, when, score]);

  const width = appWidth() - GUTTER * 2;
  const col = Math.floor((width - GAP) / 2);
  const sizes = {
    big: { width, height: Math.round(width * 0.7), compact: false },
    wide: { width, height: Math.round(width * 0.48), compact: false },
    pair: { width: col, height: Math.round(col * 1.2), compact: true },
    tall: { width: col, height: Math.round(col * 1.38), compact: true },
    short: { width: col, height: Math.round(col * 1.02), compact: true },
  };
  // Only as many as `count` allows so far (whole blocks, so the layout never shifts as more arrive).
  const visible: { year: string; blocks: GridBlock<T>[] }[] = [];
  let left = count;
  for (const sec of sections) {
    if (left <= 0) break;
    const blocks: GridBlock<T>[] = [];
    for (const b of sec.blocks) {
      if (left <= 0) break;
      blocks.push(b);
      left -= blockSize(b);
    }
    visible.push({ year: sec.year, blocks });
  }
  const block = (b: GridBlock<T>, key: string) => {
    if (b.kind === 'wide') return <Fragment key={key}>{render(b.item, b.big ? sizes.big : sizes.wide)}</Fragment>;
    if (b.kind === 'pair')
      return (
        <View key={key} style={{ flexDirection: 'row', gap: GAP }}>
          {render(b.left, sizes.pair)}
          {render(b.right, sizes.pair)}
        </View>
      );
    const [a, c] = b.flip ? [sizes.short, sizes.tall] : [sizes.tall, sizes.short];
    return (
      <View key={key} style={{ flexDirection: 'row', gap: GAP }}>
        <View style={{ gap: GAP }}>
          {render(b.left[0], a)}
          {render(b.left[1], c)}
        </View>
        <View style={{ gap: GAP }}>
          {render(b.right[0], c)}
          {render(b.right[1], a)}
        </View>
      </View>
    );
  };

  return (
    <View style={{ paddingHorizontal: GUTTER, marginTop: 34, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
        <AccentTitle before={title[0]} accent={title[1]} variant="heading" />
        {trips.length > 1 && <SortMenu order={order} onChange={setOrder} />}
      </View>
      {!trips.length ? (
        empty
      ) : (
        <>
          {years.length > 1 && (
            <View style={{ marginHorizontal: -GUTTER }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: GUTTER }}>
                <YearChip label="All" selected={year == null} onPress={() => setYear(null)} />
                {years.map((y) => (
                  <YearChip key={y} label={y} selected={year === y} onPress={() => setYear(year === y ? null : y)} />
                ))}
              </ScrollView>
            </View>
          )}
          <View style={{ gap: GAP }}>
            {visible.map((s, i) => (
                <Fragment key={s.year || 'all'}>
                  {!!s.year && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: i ? 12 : 2 }}>
                      <Text accessibilityRole="header" style={{ fontFamily: fonts.displayItalic, fontSize: 17, lineHeight: 22, color: colors.muted, fontVariant: ['tabular-nums'] }}>
                        {s.year}
                      </Text>
                      <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
                    </View>
                  )}
                  {s.blocks.map((b, j) => block(b, `${s.year}-${j}`))}
                </Fragment>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

/**
 * "Newest ▾" beside the trips heading: tap for Newest / Oldest / Top rated in a small menu under it (a see-through
 * Modal placed from where the button is on screen, so it works inside the scrolling page).
 */
function SortMenu({ order, onChange }: { order: Order; onChange: (o: Order) => void }) {
  const button = useRef<ComponentRef<typeof View>>(null);
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
  const screen = useWindowDimensions();
  const label = ORDERS.find(([id]) => id === order)?.[1] ?? '';
  const open = () => button.current?.measureInWindow((x, y, w, h) => setAt({ top: y + h + 6, right: Math.max(8, screen.width - (x + w)) }));
  return (
    <>
      <Pressable
        ref={button}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`Order: ${label}. Change the order`}
        accessibilityState={{ expanded: !!at }}
        hitSlop={10}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 4, opacity: pressed ? 0.6 : 1 })}
      >
        <Text variant="small" style={{ fontFamily: fonts.sansSemiBold, color: colors.ink }}>
          {label}
        </Text>
        <View style={{ transform: [{ rotate: '90deg' }] }}>
          <ChevronIcon color={colors.ink} size={12} strokeWidth={2.4} />
        </View>
      </Pressable>
      <Modal visible={!!at} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setAt(null)}>
        <Pressable style={{ flex: 1 }} onPress={() => setAt(null)} accessibilityLabel="Close the order menu" accessibilityRole="button">
          {at && (
            <View
              accessibilityRole="menu"
              style={{ position: 'absolute', top: at.top, right: at.right, minWidth: 170, backgroundColor: colors.bg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, paddingVertical: 6, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}
            >
              {ORDERS.map(([id, name]) => (
                <Pressable
                  key={id}
                  onPress={() => {
                    onChange(id);
                    setAt(null);
                  }}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected: order === id }}
                  accessibilityLabel={`Order: ${name}`}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingHorizontal: 16, minHeight: 44, backgroundColor: pressed ? colors.sageSoft : 'transparent' })}
                >
                  <Text variant="body" style={{ fontFamily: order === id ? fonts.sansSemiBold : fonts.sans, color: order === id ? colors.action : colors.ink }}>
                    {name}
                  </Text>
                  {order === id && <Text style={{ color: colors.action, fontSize: 15 }}>✓</Text>}
                </Pressable>
              ))}
            </View>
          )}
        </Pressable>
      </Modal>
    </>
  );
}

function YearChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label === 'All' ? 'Show trips from all years' : `Show trips from ${label}`}
      hitSlop={{ top: 8, bottom: 8 }}
      style={{ borderRadius: 999, paddingHorizontal: 13, height: 30, justifyContent: 'center', backgroundColor: selected ? colors.sage + '73' : 'transparent', borderWidth: 1, borderColor: selected ? 'transparent' : colors.line }}
    >
      <Text variant="small" style={{ color: colors.ink, fontVariant: ['tabular-nums'] }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** "Their words" in curly quotes, however they were written. */
export const quoted = (s: string | null | undefined) => (s && s.trim() ? `“${s.trim().replace(/^[“"]+|[”"]+$/g, '')}”` : null);

/**
 * One trip in a profile's grid: the front of its postcard (photo, place, country, score stamp, month) at the size the
 * grid gives it. Tap opens the trip.
 */
export function TripTile({ item, box, onPress, accessibilityLabel }: { item: FeedItem; box: TripBox; onPress: () => void; accessibilityLabel: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={accessibilityLabel} style={({ pressed }) => ({ width: box.width, opacity: pressed ? 0.88 : 1 })}>
      <PostcardFront item={item} width={box.width} height={box.height} compact={box.compact} />
    </Pressable>
  );
}

/** A friend's trip as the feed's postcard data. */
export function friendTripItem(trip: FriendTrip): FeedItem {
  const pic = tripPic(trip, 0);
  return {
    id: trip.id,
    who: trip.who,
    face: trip.face,
    faceUri: trip.faceUrl ?? null,
    place: tripPlace(trip),
    region: trip.region,
    country: trip.country,
    month: trip.month.toUpperCase(),
    photo: pic?.photo ?? null,
    photoUri: pic?.uri ?? null,
    quote: quoted(trip.quote),
    score: trip.score,
    stayType: trip.stay?.type ?? '',
    stayName: trip.stay?.name ?? '',
    stayScore: trip.stay?.score ?? null,
    slug: trip.slug,
  };
}

/** A friend's trip in their profile's grid. Tap opens the trip (app/friend-trip/[id]). */
export function FriendTripTile({ trip, box }: { trip: FriendTrip; box: TripBox }) {
  return (
    <TripTile
      item={friendTripItem(trip)}
      box={box}
      onPress={() => router.push(`/friend-trip/${trip.id}`)}
      accessibilityLabel={`${trip.who}'s ${tripPlace(trip)} trip, ${trip.month}, ${trip.score.toFixed(1)} out of 10. Open the trip`}
    />
  );
}
