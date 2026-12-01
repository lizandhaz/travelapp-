import { router } from 'expo-router';
import { Fragment, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { appWidth, colors, fonts, GUTTER, radius } from '@/constants/theme';
import { tripPic, tripPlace, type FriendTrip } from '@/lib/friendTrips';
import type { PhotoName } from '@/lib/photos';
import { getPlace, photoForPlaceName, type FeedItem } from '@/lib/sample';
import { TASTE_LABELS } from '@/lib/taste';
import { AccentTitle } from './AccentTitle';
import { PostcardFront } from './FeedPostcards';
import { BedIcon, ChevronIcon, LockIcon } from './Icons';
import { PhotoFill } from './Photo';
import { Text } from './Text';
import { Button } from './ui';
import { blockSize, byYear, gridBlocks, type GridBlock } from '@/lib/tripGrid';

/**
 * The pieces every profile shares (owner, Nov 2026: "everyone's profile the same as mine"): You
 * (app/(tabs)/profile.tsx) and a friend's profile (app/person/[who]/index.tsx) are built from these.
 */

/** The slim bar above a profile: back on the left (other people's), one small icon on the right (settings, or •••). */
export function ProfileBar({ left, right }: { left?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ paddingHorizontal: GUTTER, paddingTop: 8, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View>{left}</View>
      <View>{right}</View>
    </View>
  );
}

/** A small, plain icon button for the bar (no circle): 44 points to tap, the icon itself small. */
export function BarIcon({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={({ pressed }) => ({ width: 36, height: 36, alignItems: 'flex-end', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
      {children}
    </Pressable>
  );
}

/**
 * The person (owner, Nov 2026: "clean, like a well-designed travel journal"): picture, name, then "@handle" with a small
 * lock for a private account and anything else worth a word (home town), then followers and following. Nothing is cut
 * off: the name shrinks to fit and the handle line wraps. `children` sit under it in the same column (one quiet link
 * on You).
 */
export function ProfileTop({
  picture,
  name,
  handle,
  locked = false,
  extra,
  counts,
  children,
}: {
  picture: React.ReactNode;
  name: string;
  handle: string;
  locked?: boolean;
  /** After the handle: "London", "Example profile". */
  extra?: string[];
  counts: { label: string; n: number | undefined; onPress: () => void }[];
  children?: React.ReactNode;
}) {
  const bits = (extra ?? []).filter(Boolean);
  return (
    <View style={{ paddingHorizontal: GUTTER, paddingTop: 6, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      {picture}
      <View style={{ flex: 1, gap: 3 }}>
        <Text variant="title" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontSize: 28, lineHeight: 32 }}>
          {name}
        </Text>
        <View accessible accessibilityLabel={`@${handle}${locked ? ', private account' : ''}${bits.length ? `, ${bits.join(', ')}` : ''}`} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 5 }}>
          <Text variant="small">@{handle}</Text>
          {locked && <LockIcon color={colors.muted} size={12} />}
          {bits.map((b) => (
            <Text key={b} variant="small">
              · {b}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 2, marginTop: 2 }}>
          {counts.map((c) => (
            <Pressable key={c.label} onPress={c.onPress} accessibilityRole="link" accessibilityLabel={`${c.n ?? 0} ${c.n === 1 ? c.label.toLowerCase().replace(/s$/, '') : c.label.toLowerCase()}. Show them`} hitSlop={6}>
              <Text variant="small" style={{ color: colors.muted }}>
                <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.ink, fontVariant: ['tabular-nums'] }}>{c.n ?? '–'}</Text> {c.n === 1 ? c.label.toLowerCase().replace(/s$/, '') : c.label.toLowerCase()}
              </Text>
            </Pressable>
          ))}
        </View>
        {children}
      </View>
    </View>
  );
}

/** One quiet text link (You's "Find friends"): small, terracotta, a big enough area to tap. */
export function QuietLink({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={10} style={({ pressed }) => ({ alignSelf: 'flex-start', marginTop: 4, opacity: pressed ? 0.6 : 1 })}>
      <Text variant="link" style={{ fontSize: 14 }}>
        {title}
      </Text>
    </Pressable>
  );
}

/**
 * Someone else's profile: one compact Follow / Following button, with "Follows you" (and "Example profile" on sample
 * friends) as small quiet text beside it rather than more pills (owner, Nov 2026: one clear action per section).
 */
export function FollowRow({ title, on, followsYou, onPress, disabled, accessibilityLabel, note }: { title: string; on: boolean; followsYou?: boolean; onPress: () => void; disabled?: boolean; accessibilityLabel: string; note?: string }) {
  const side = [followsYou ? 'Follows you' : null, note ?? null].filter(Boolean).join(' · ');
  return (
    <View style={{ paddingHorizontal: GUTTER, marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Button title={title} kind={on ? 'outline' : 'accent'} size="sm" style={{ minWidth: 132 }} disabled={disabled} onPress={onPress} accessibilityLabel={accessibilityLabel} />
      {!!side && (
        <Text variant="small" style={{ flex: 1 }}>
          {side}
        </Text>
      )}
    </View>
  );
}

/**
 * Trips, countries and share of the world on one light line with thin dividers (owner, Nov 2026: the three coloured
 * boxes "look a bit generic"; "lighter and more editorial"). The travel map sits directly under it, so stats and map
 * read as one section. `onCountries` makes Countries and "% of the world" tappable (You: the countries you've been to).
 */
export function ProfileStats({ trips, countries, onCountries, known = true }: { trips: number; countries: number; onCountries?: () => void; /** False while trips are loading or couldn't load: dashes, not a misleading 0. */ known?: boolean }) {
  const hint = 'Shows the countries you’ve been to.';
  const open = known ? onCountries : undefined;
  return (
    <View style={{ marginHorizontal: GUTTER, marginTop: 24, flexDirection: 'row', alignItems: 'stretch', borderTopWidth: 1, borderColor: colors.line, paddingTop: 16, paddingBottom: 4 }}>
      <Stat label={trips === 1 ? 'Trip' : 'Trips'} value={known ? trips : '–'} />
      <View style={{ width: 1, backgroundColor: colors.line }} />
      <Stat label={countries === 1 ? 'Country' : 'Countries'} value={known ? countries : '–'} onPress={open} a11y={`${countries} ${countries === 1 ? 'country' : 'countries'}. ${hint}`} />
      <View style={{ width: 1, backgroundColor: colors.line }} />
      <Stat label="Of the world" value={known ? worldShare(countries) : '–'} onPress={open} a11y={`${worldShare(countries)} of the world. ${hint}`} />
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

/**
 * "Your taste" / "Tom's taste" as one tidy line of small text (owner, Nov 2026: no bordered chips with arrows):
 * "Beaches · Food · Islands · Culture" under a small label, each word opening the places for that taste
 * (app/taste/[tag].tsx). The top four, or fewer on a small phone so it stays on one line.
 */
export function TasteLine({ label, tastes }: { label: string; tastes: string[] }) {
  // As many of the top four as fit on one line (roughly 8 points a letter, 24 for each " · "), so a small phone never
  // ends a line on a stray dot. Always at least two.
  const room = appWidth() - GUTTER * 2;
  const shown: string[] = [];
  let used = 0;
  for (const t of tastes.slice(0, 4)) {
    const w = (TASTE_LABELS[t] ?? t).length * 8 + (shown.length ? 24 : 0);
    if (shown.length >= 2 && used + w > room) break;
    shown.push(t);
    used += w;
  }
  if (!shown.length) return null;
  return (
    <View style={{ paddingHorizontal: GUTTER, marginTop: 26, gap: 5 }}>
      <Text variant="label" style={{ fontSize: 10 }}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
        {shown.map((t, i) => {
          const name = TASTE_LABELS[t] ?? t;
          return (
            <View key={t} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Pressable
                onPress={() => router.push({ pathname: '/taste/[tag]', params: { tag: t } })}
                accessibilityRole="link"
                accessibilityLabel={`${name}. See places picked for this taste`}
                hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
                style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
              >
                <Text style={{ fontFamily: fonts.sans, fontSize: 15, lineHeight: 24, color: colors.ink }}>{name}</Text>
              </Pressable>
              {i < shown.length - 1 && (
                <Text accessibilityElementsHidden importantForAccessibility="no" style={{ fontSize: 15, lineHeight: 24, color: colors.muted }}>
                  {'  ·  '}
                </Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** How wide a board's card is in a profile's row: every card the same. */
export const BOARD_TILE = 128;

/**
 * One board in a profile's row: a square cover, the title on up to two lines (never cut off mid-word with "…" for
 * ordinary names), one small line under it. Every card is the same size, whoever's profile it's on.
 */
export function BoardCard({ cover, title, meta, onPress, accessibilityLabel }: { cover: React.ReactNode; title: string; meta?: string; onPress?: () => void; accessibilityLabel: string }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'link' : 'text'} accessibilityLabel={accessibilityLabel} style={({ pressed }) => ({ width: BOARD_TILE, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ width: BOARD_TILE, height: BOARD_TILE, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.sand }}>{cover}</View>
      <Text numberOfLines={2} style={{ fontFamily: fonts.sansSemiBold, fontSize: 14, lineHeight: 18, color: colors.ink, marginTop: 8 }}>
        {title}
      </Text>
      {!!meta && (
        <Text variant="tiny" numberOfLines={1} style={{ marginTop: 1 }}>
          {meta}
        </Text>
      )}
    </Pressable>
  );
}

/** The photo for the "Hotels I love" board: the first of the hotels' places we have a photo of (a board's cover is its places). */
export function lovedHotelsCover(hotels: { place: string; slug: string | null }[]): PhotoName | null {
  for (const h of hotels) {
    const photo = (h.slug ? getPlace(h.slug)?.photo : null) ?? photoForPlaceName(h.place);
    if (photo) return photo;
  }
  return null;
}

/** What goes in the square of the "Hotels I love" board: its places' photo, else a quiet bed on sage. */
export function LovedHotelsCover({ hotels }: { hotels: { place: string; slug: string | null }[] }) {
  const photo = lovedHotelsCover(hotels);
  return photo ? (
    <PhotoFill photo={photo} />
  ) : (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sageSoft }}>
      <BedIcon color={colors.olive} size={30} />
    </View>
  );
}

/**
 * "Hotels I love" as a board that makes itself (owner, Nov 2026: the row of ♥ chips with "Edit" looked cluttered): one
 * more card in the boards row once you've loved a hotel, opening Hotels you love (where they're listed, added and
 * removed). They still shape your scores exactly as before (taste.tsx).
 */
export function LovedHotelsBoard({ hotels }: { hotels: { name: string; place: string; slug: string | null }[] }) {
  if (!hotels.length) return null;
  const meta = `${hotels.length} ${hotels.length === 1 ? 'hotel' : 'hotels'}`;
  return <BoardCard cover={<LovedHotelsCover hotels={hotels} />} title="Hotels I love" meta={meta} onPress={() => router.push('/hotels')} accessibilityLabel={`Hotels I love, ${meta}`} />;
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
 * (lib/tripGrid.ts). One control: "Newest ▾" beside the heading, a small menu with the order (Newest / Oldest / Top
 * rated) and the years. By date with every year showing, trips sit under small year headings.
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
        {trips.length > 1 && <SortMenu order={order} onOrder={setOrder} years={years} year={year} onYear={setYear} />}
      </View>
      {!trips.length ? (
        empty
      ) : (
        <>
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
 * The one control for a profile's trips (owner, Nov 2026: one slim control, no rows of chips): "Newest ▾" beside the
 * heading ("Newest · 2025 ▾" with a year picked). Tap for a small menu under it with the order (Newest / Oldest / Top
 * rated) and, when there's more than one year, the years. A see-through Modal placed from where the button is on
 * screen, so it works inside the scrolling page.
 */
function SortMenu({ order, onOrder, years, year, onYear }: { order: Order; onOrder: (o: Order) => void; years: string[]; year: string | null; onYear: (y: string | null) => void }) {
  const button = useRef<ComponentRef<typeof View>>(null);
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
  const screen = useWindowDimensions();
  const name = ORDERS.find(([id]) => id === order)?.[1] ?? '';
  const label = year ? `${name} · ${year}` : name;
  const open = () => button.current?.measureInWindow((x, y, w, h) => setAt({ top: y + h + 6, right: Math.max(8, screen.width - (x + w)) }));
  const close = () => setAt(null);
  // Keep the menu on screen when it opens low down (a long list of years scrolls inside it).
  const maxHeight = at ? Math.max(180, screen.height - at.top - 24) : 0;
  return (
    <>
      <Pressable
        ref={button}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`Showing ${year ? `${year}, ` : ''}${name.toLowerCase()} first. Change the order or year`}
        accessibilityState={{ expanded: !!at }}
        hitSlop={10}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 4, opacity: pressed ? 0.6 : 1 })}
      >
        <Text variant="small" style={{ fontFamily: fonts.sansSemiBold, color: colors.ink, fontVariant: ['tabular-nums'] }}>
          {label}
        </Text>
        <View style={{ transform: [{ rotate: '90deg' }] }}>
          <ChevronIcon color={colors.ink} size={12} strokeWidth={2.4} />
        </View>
      </Pressable>
      <Modal visible={!!at} transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
        <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="Close the menu" accessibilityRole="button">
          {at && (
            <View
              accessibilityRole="menu"
              style={{ position: 'absolute', top: at.top, right: at.right, minWidth: 180, maxHeight, backgroundColor: colors.bg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}
            >
              <ScrollView bounces={false} contentContainerStyle={{ paddingVertical: 6 }}>
                {ORDERS.map(([id, text]) => (
                  <MenuRow
                    key={id}
                    text={text}
                    on={order === id}
                    label={`Order: ${text}`}
                    onPress={() => {
                      onOrder(id);
                      close();
                    }}
                  />
                ))}
                {years.length > 1 && (
                  <>
                    <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 6 }} />
                    {[null, ...years].map((y) => (
                      <MenuRow
                        key={y ?? 'all'}
                        text={y ?? 'All years'}
                        on={year === y}
                        label={y ? `Show trips from ${y}` : 'Show trips from all years'}
                        onPress={() => {
                          onYear(y);
                          close();
                        }}
                      />
                    ))}
                  </>
                )}
              </ScrollView>
            </View>
          )}
        </Pressable>
      </Modal>
    </>
  );
}

function MenuRow({ text, on, label, onPress }: { text: string; on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="menuitem"
      accessibilityState={{ selected: on }}
      accessibilityLabel={label}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingHorizontal: 16, minHeight: 44, backgroundColor: pressed ? colors.sageSoft : 'transparent' })}
    >
      <Text variant="body" style={{ fontFamily: on ? fonts.sansSemiBold : fonts.sans, color: on ? colors.action : colors.ink, fontVariant: ['tabular-nums'] }}>
        {text}
      </Text>
      {on && <Text style={{ color: colors.action, fontSize: 15 }}>✓</Text>}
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
    eats: trip.eats.map((e) => e.name),
    tip: trip.tips[0]?.tip ?? null,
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
