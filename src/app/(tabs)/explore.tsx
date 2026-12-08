import { router, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccentTitle } from '@/components/AccentTitle';
import { BoardTile, PlaceCard, Row, TrendCard } from '@/components/cards';
import { CollectionTile } from '@/components/explore';
import { PeopleResults, usePeopleResults } from '@/components/PeopleResults';
import { NoResults, openHit, RecentSearches, SearchResults } from '@/components/SearchResults';
import { ChevronIcon, PinIcon, SearchIcon } from '@/components/Icons';
import { Text } from '@/components/Text';
import { TasteSection } from '@/components/TasteBadges';
import { TopPicksSection } from '@/components/TopPicks';
import { Chip, Input, Screen, SectionHeader } from '@/components/ui';
import { colors, GUTTER, appWidth, radius } from '@/constants/theme';
import { collectionTiles, curateExploreFeed, exploreFeed, searchTrips, type FeedItem } from '@/lib/explore';
import { searchNames, suggestNames, type NameHit } from '@/lib/placeSearch';
import { clearRecentSearches, loadRecentSearches, rememberSearch } from '@/lib/recentSearches';
import { useTaste } from '@/lib/taste';
import { useTopPicks } from '@/lib/topPicks';
import { useTrending } from '@/lib/trendingLive';
import { useExploreDeparture } from '@/lib/useExploreDeparture';

/**
 * Where your trips start, beside "Just for you" (owner, Nov 2026: visible and easy to change, but quiet): a small outline
 * pill with a pin, "From London" and a ⌄. With no city yet it offers "Add your city". Opens the departure city page.
 */
function CityPill({ name }: { name: string | null }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name ? `Trips from ${name}. Change your city` : 'Add your city to see trips from it'}
      onPress={() => router.push('/departure-city')}
      hitSlop={8}
      style={({ pressed }) => ({
        maxWidth: '52%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingLeft: 9,
        paddingRight: 10,
        paddingVertical: 5,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: pressed ? colors.sageSoft : colors.bg,
      })}
    >
      <PinIcon color={colors.muted} size={13} strokeWidth={1.8} />
      <Text variant="tiny" numberOfLines={1} style={{ color: name ? colors.ink : colors.muted, flexShrink: 1 }}>
        {name ? `From ${name}` : 'Add your city'}
      </Text>
      <View style={{ transform: [{ rotate: '90deg' }] }}>
        <ChevronIcon color={colors.muted} size={10} strokeWidth={2.2} />
      </View>
    </Pressable>
  );
}

const STAYS = ['Riad', 'Villa', 'Ryokan', 'Hotel', 'B&B', 'Airbnb', 'Other'];

/** Filter chips → which feed tiles they show. */
const FILTERS: { id: string; label: string; match: (b: FeedItem) => boolean }[] = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'islands', label: 'Islands & beaches', match: (b) => /island|beach/i.test(b.sub) },
  { id: 'weekends', label: 'Weekends', match: (b) => /weekend/i.test(b.sub) },
  { id: 'overnight', label: 'One night away', match: (b) => b.kind === 'One night away' || /one night/i.test(b.sub) },
  { id: 'destinations', label: 'Destinations', match: (b) => b.kind === 'place' },
  { id: 'stays', label: 'Stays', match: (b) => STAYS.includes(b.kind) },
  { id: 'food', label: 'Food', match: (b) => b.kind === 'Eat' },
  { id: 'todo', label: 'Things to do', match: (b) => b.kind === 'Do' },
  { id: 'gems', label: 'Hidden gems', match: (b) => b.kind === 'Hidden gem' },
  { id: 'culture', label: 'Culture', match: (b) => b.kind.startsWith('Culture') },
];

/** Taste stamps to explore before we know yours. */
const EVERYONE_TASTES = ['beach', 'island', 'city', 'food', 'culture', 'mountains', 'wildlife', 'ski'];

/** How many tiles to show at first, and how many more load as you near the bottom. */
const PAGE = 60;

/**
 * Explore is for discovery (owner, 8 Dec 2026: "give each tab one clear job"). Top to bottom: the "Explore" heading,
 * the search bar and filter chips (pinned), Top picks for you (moved from Home), Trending this month (top 10,
 * lib/trending.ts), Dip into collections, your taste stamps (each opens its taste page), then "Just for you": a long
 * feed of places and things to stay, eat, do and see, ordered by where your trips start, which keeps loading as you
 * scroll. Nothing shows twice: the grid leaves out the top picks and trending places. On iPad it uses more width:
 * three or four columns.
 */
export default function Explore() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(PAGE);

  const feed = useMemo(() => exploreFeed(), []);
  const collections = useMemo(() => collectionTiles(), []);
  const collectionLinks = useMemo(() => new Set(collections.map(({ id }) => `/collection/${id}`)), [collections]);
  const { city, groups, weekends, nearLondon } = useExploreDeparture();
  const trending = useTrending();
  const { personal, picks } = useTopPicks();
  const width = appWidth(true);
  // Two columns on a phone; three or four on an iPad.
  const columns = width >= 900 ? 4 : width >= 700 ? 3 : 2;

  // Text search takes priority. Trending and collections belong to the unfiltered browse view.
  const searching = !!query.trim();
  // Names first (owner, 1 Dec 2026: "sard" must find Sardinia first): destinations, towns, hotels and restaurants by
  // how well the name matches (lib/placeSearch.ts), lightly lifted by your taste and saves. Worked out a beat behind
  // the typing (useDeferredValue) so the box never lags.
  const typed = useDeferredValue(query);
  const taste = useTaste();
  const names = useMemo(() => {
    if (!typed.trim()) return [];
    const boost = (slug: string) => (taste.ready ? Math.max(0, Math.min(1, ((taste.forSlug(slug)?.score ?? 7.5) - 7.5) / 2 + (taste.isSaved(slug) ? 0.4 : 0))) : 0);
    return searchNames(typed, { boost });
  }, [typed, taste]);
  const search = useMemo(() => (typed.trim() ? searchTrips(typed) : null), [typed]);
  // "Best matches" by description ("beach in May", "golf") when the search asks for more than a name; for a plain word
  // that's no name, the places whose pages mention it ("turtles").
  const described = !!search && (search.structured || names.length === 0);
  const noneAtAll = searching && typed === query && !names.length && !search?.places.length;
  // People too (Home's search bar says "Search a place, hotel or friend"), from two letters.
  const people = usePeopleResults(typed);
  const nothing = noneAtAll && !people.length;
  const suggestions = useMemo(() => (nothing ? suggestNames(typed) : []), [nothing, typed]);
  // Recent searches, shown while the box is empty and in use.
  const [focused, setFocused] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    loadRecentSearches().then((r) => live && setRecent(r));
    // Get the name index ready while the screen settles, so the first letter is instant.
    const warm = setTimeout(() => searchNames('a'), 600);
    return () => {
      live = false;
      clearTimeout(warm);
    };
  }, []);
  const remember = (text: string) => rememberSearch(text, recent).then(setRecent);
  const open = (h: NameHit) => {
    remember(query.trim() || h.name);
    Keyboard.dismiss();
    openHit(h);
  };
  const best = useMemo(() => search?.places.slice(0, 12) ?? [], [search]);
  const browse = !searching && filter === 'all';
  const matching = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    const f = FILTERS.find((x) => x.id === filter)!;
    // With a departure city, "Weekends" means short hops from it (the prototype's lines are all from London).
    const fits = f.id === 'weekends' && city ? (b: FeedItem) => b.kind === 'place' && !!b.slug && weekends.has(b.slug) : f.match;
    return feed.filter((b) => b.photo && fits(b) && !(browse && b.href && collectionLinks.has(b.href))
      && (!words.length || words.some((w) => `${b.name} ${b.sub} ${b.kind}`.toLowerCase().includes(w))));
  }, [browse, city, collectionLinks, feed, filter, query, weekends]);
  // Every destination once: the grid leaves out what Top picks and Trending already show (or a search's best matches).
  const featured = useMemo(() => (browse ? [...trending.items, ...picks] : best), [best, browse, picks, trending.items]);
  const shown = useMemo(() => curateExploreFeed(matching, featured, searching ? [] : groups, nearLondon), [featured, groups, matching, nearLondon, searching]);
  const visible = shown.slice(0, limit);
  const cols = Array.from({ length: columns }, (_, c) => visible.filter((_, i) => i % columns === c));
  const heights = [230, 170, 200, 250, 180];
  const cardWidth = (width - GUTTER * 2 - 14 * (columns - 1)) / columns;

  // Focused results appear directly under the sticky search bar and chips.
  const insets = useSafeAreaInsets();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const toTop = () => scroller.current?.scrollTo({ y: 0, animated: false });

  // Links from Home (owner, 8 Dec 2026): its search bar (?search=1 → the box, ready to type), its quick chips
  // (?section=picks|trending|collections → scroll to that section; ?chip=near → trips near you) and "See all".
  // `at` changes on every tap, so the same chip twice still works.
  const params = useLocalSearchParams<{ search?: string; section?: string; chip?: string; at?: string }>();
  const box = useRef<ComponentRef<typeof TextInput>>(null);
  const sectionY = useRef<Record<string, number>>({});
  const stickyH = useRef(0);
  const pending = useRef<string | null>(null);
  const scrollToSection = (id: string) => {
    const y = sectionY.current[id];
    if (y == null) return false;
    scroller.current?.scrollTo({ y: Math.max(0, y - stickyH.current - 6), animated: true });
    pending.current = null;
    return true;
  };
  const onPlaced = (id: string, y: number) => {
    sectionY.current[id] = y;
    if (pending.current === id) setTimeout(() => scrollToSection(id), 60);
  };
  // A new tap from Home: set the filter while rendering (React's way to follow a changed prop), then scroll or focus.
  const [seen, setSeen] = useState<string | undefined>(undefined);
  if (params.at && params.at !== seen) {
    setSeen(params.at);
    if (params.chip === 'near') {
      setQuery('');
      setFilter('weekends');
      setLimit(PAGE);
    } else if (params.section) {
      setQuery('');
      setFilter('all');
    }
  }
  useEffect(() => {
    if (!params.at) return;
    if (params.search) {
      box.current?.focus();
    } else if (params.chip === 'near') {
      scroller.current?.scrollTo({ y: 0, animated: false });
    } else if (params.section) {
      pending.current = params.section;
      // Already laid out (Explore was open before): scroll now; otherwise when the section appears.
      setTimeout(() => pending.current && scrollToSection(pending.current), 80);
    }
    // Only a new tap (a new `at`) should do anything.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.at]);

  const pick = (id: string) => {
    setFilter(id);
    setLimit(PAGE);
    toTop();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <Screen
        ref={scroller}
        keyboard
        tabBar
        wide
        noTopInset
        stickyHeaderIndices={[1]}
        scrollEventThrottle={200}
        onScroll={({ nativeEvent: { layoutMeasurement, contentOffset, contentSize } }) => {
          // Load the next batch on its own when you're within about two screens of the bottom.
          if (shown.length > limit && contentOffset.y + layoutMeasurement.height > contentSize.height - layoutMeasurement.height * 2) {
            setLimit((l) => Math.min(l + PAGE, shown.length));
          }
        }}
      >
        {/* The page's heading scrolls away; the search bar and chips under it stay pinned. */}
        <View style={{ paddingHorizontal: GUTTER, paddingTop: 16 }}>
          <AccentTitle accent="Explore" />
        </View>
        <View style={{ backgroundColor: colors.bg, paddingTop: 12, paddingBottom: 12 }} onLayout={(e) => (stickyH.current = e.nativeEvent.layout.height)}>
          <View style={{ paddingHorizontal: GUTTER }}>
            <Input
              ref={box}
              value={query}
              onChangeText={(t) => {
                if (!!t.trim() !== searching) toTop();
                setQuery(t);
                setLimit(PAGE);
              }}
              onSubmitEditing={() => {
                toTop();
                remember(query);
              }}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="Search places, hotels, friends or a trip"
              accessibilityLabel="Search places, hotels, friends, or describe your perfect trip"
              returnKeyType="search"
              icon={<SearchIcon color={colors.muted} />}
              style={{ paddingVertical: 14 }}
            />
          </View>
          <View style={{ marginTop: 12 }}>
            <Row gap={8}>
              {FILTERS.map((f) => (
                <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => pick(f.id)} />
              ))}
            </Row>
          </View>
        </View>

        {!searching && focused && (
          <RecentSearches
            items={recent}
            onPick={(q) => {
              setQuery(q);
              setLimit(PAGE);
              toTop();
            }}
            onClear={() => {
              setRecent([]);
              clearRecentSearches();
            }}
          />
        )}
        {searching && <PeopleResults people={people} query={typed} />}
        {searching && names.length > 0 && (
          <View style={{ paddingTop: people.length ? 0 : 4, paddingBottom: 26 }}>
            <SearchResults hits={names} onOpen={open} labelled={people.length > 0} />
          </View>
        )}
        {nothing && (
          <View style={{ paddingTop: 8, paddingBottom: 26 }}>
            <NoResults query={typed} suggestions={suggestions} onOpen={open} />
          </View>
        )}
        {browse && (
          <>
            {/* Top picks for you (owner, 8 Dec 2026: moved here from Home). */}
            <View style={{ marginTop: 10 }} onLayout={(e) => onPlaced('picks', e.nativeEvent.layout.y)}>
              <TopPicksSection picks={picks} personal={personal} width={width} />
            </View>
            {/* The same photo cards as before, now ten (owner, 3 Dec 2026), ranked by lib/trending.ts. */}
            <View style={{ marginTop: 30 }} onLayout={(e) => onPlaced('trending', e.nativeEvent.layout.y)}>
              <SectionHeader>Trending this month</SectionHeader>
              <Row>
                {trending.items.map((t) => (
                  <TrendCard key={t.slug} item={{ slug: t.slug, name: t.name, photo: t.photo, sub: t.reason, rank: `#${t.rank}${t.up ? ' ↑' : ''}` }} width={170} height={180} />
                ))}
              </Row>
            </View>
            <View style={{ marginTop: 30 }} onLayout={(e) => onPlaced('collections', e.nativeEvent.layout.y)}>
              <SectionHeader>
                <AccentTitle before="Dip into" accent="collections" variant="heading" />
              </SectionHeader>
              <Row>
                {collections.map((c) => (
                  <CollectionTile key={c.id} id={c.id} title={c.title} photo={c.photo} count={c.count} />
                ))}
              </Row>
            </View>
            {/* Your tastes as stamps, each opening its page (the same stamps as on your profile). */}
            <TasteSection label={personal ? 'Explore by your taste' : 'Explore by taste'} tastes={personal ? taste.tastes : EVERYONE_TASTES} />
          </>
        )}

        <View style={{ paddingTop: browse ? 30 : 12 }}>
          {described && search && search.places.length > 0 && (
            <View style={{ marginBottom: 30 }}>
              <View style={{ paddingHorizontal: GUTTER, marginBottom: 6 }}>
                {search.structured ? <AccentTitle before="Best" accent="matches" variant="heading" /> : <AccentTitle before="Places that" accent="mention" after="it" variant="heading" />}
              </View>
              {search.structured && (
                <Text variant="tiny" style={{ paddingHorizontal: GUTTER, marginBottom: 14 }} accessibilityLabel={`Looking for ${search.understood.join(', ')}`}>
                  Looking for <Text variant="tiny" style={{ color: colors.accentText }}>{search.understood.join(' · ')}</Text>
                </Text>
              )}
              {best.length ? (
                <View style={{ paddingHorizontal: GUTTER, flexDirection: 'row', flexWrap: 'wrap', gap: 14, rowGap: 22 }}>
                  {best.map((p) => (
                    <PlaceCard key={p.slug} item={p} width={cardWidth} height={cardWidth * 1.1} />
                  ))}
                </View>
              ) : (
                <Text variant="bodySoft" style={{ paddingHorizontal: GUTTER }}>
                  No place has all of that yet. Try fewer words, like “beach” or “February”.
                </Text>
              )}
            </View>
          )}
          {!(search && shown.length === 0) && !nothing && (
            <View style={{ paddingHorizontal: GUTTER, marginBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              {search ? <AccentTitle before="More" accent="ideas" variant="heading" />
                : searching ? <AccentTitle before="Search" accent="results" variant="heading" />
                : <AccentTitle before="Just" accent="for you" variant="heading" />}
              {!searching && city !== undefined && <CityPill name={city?.name ?? null} />}
            </View>
          )}
          <View style={{ paddingHorizontal: GUTTER, flexDirection: 'row', gap: 12 }}>
            {cols.map((col, c) => (
              <View key={c} style={{ flex: 1 }}>
                {col.map((b, i) => (
                  <BoardTile key={`${b.slug}-${b.name}`} item={b} height={heights[(i * columns + c) % heights.length]} />
                ))}
              </View>
            ))}
          </View>
          {shown.length > limit && (
            <View style={{ paddingVertical: 18, alignItems: 'center' }} accessibilityLabel="Loading more">
              <ActivityIndicator color={colors.muted} />
            </View>
          )}
          {shown.length === 0 && !search && (
            <Text variant="bodySoft" style={{ textAlign: 'center', marginTop: 24, paddingHorizontal: GUTTER }}>
              Nothing matches that yet. Try other words, or tap All.
            </Text>
          )}
        </View>
      </Screen>
    </View>
  );
}
