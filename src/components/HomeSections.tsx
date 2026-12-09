import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { APP_NAME } from '@/constants/brand';
import { appWidth, colors, fonts, GUTTER, radius } from '@/constants/theme';
import { collectionTiles } from '@/lib/explore';
import { fitLines, fitWordSize } from '@/lib/fit';
import { photoForPlaceName } from '@/lib/sample';
import type { Trip } from '@/lib/trips';
import { useTripPhoto } from '@/lib/useTripPhoto';
import { bannerLine, type YearSummary } from '@/lib/yearInTravel';
import { AccentTitle } from './AccentTitle';
import { Row } from './cards';
import { BoardIcon, ChevronIcon, CloseIcon, PinIcon, SearchIcon, StarIcon, TrendIcon } from './Icons';
import { PhotoStamp, PhotoTile } from './Photo';
import { Text } from './Text';
import { Button, SectionHeader } from './ui';

/**
 * The pieces of Home (owner, 8 Dec 2026: "redesign it using Beli's structure", our own look): the search bar, the
 * quick chips, the invite card, the year banner, featured collections and the empty feed. Explore links carry a
 * `section` (or `search` / `chip`) and `at` (a fresh value, so tapping the same chip twice still works).
 */
const at = () => String(Date.now());
export const openExplore = (params: Record<string, string>) => router.navigate({ pathname: '/explore', params: { ...params, at: at() } });

/** "Search a place, hotel or friend": looks like a search box; tapping it opens Explore's search, ready to type. */
export function HomeSearchBar() {
  return (
    <Pressable
      onPress={() => openExplore({ search: '1' })}
      accessibilityRole="search"
      accessibilityLabel="Search a place, hotel or friend"
      style={({ pressed }) => ({ marginHorizontal: GUTTER, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.sageSoft : colors.card })}
    >
      <SearchIcon color={colors.muted} />
      <Text variant="bodySoft" numberOfLines={1} style={{ flex: 1 }}>
        Search a place, hotel or friend
      </Text>
    </Pressable>
  );
}

type QuickChip = { label: string; icon: (c: string) => React.ReactNode; onPress: () => void; hint: string };
const CHIPS: QuickChip[] = [
  { label: 'Trending', icon: (c) => <TrendIcon color={c} size={16} strokeWidth={2} />, onPress: () => openExplore({ section: 'trending' }), hint: 'Opens Trending this month in Explore' },
  { label: 'Near you', icon: (c) => <PinIcon color={c} size={16} strokeWidth={2} />, onPress: () => openExplore({ chip: 'near' }), hint: 'Opens trips near you in Explore' },
  // A board of places, hotels and restaurants (rule 6: no dates, itineraries or bookings).
  { label: 'Plan a trip', icon: (c) => <BoardIcon color={c} size={16} strokeWidth={2} />, onPress: () => router.push('/list/new'), hint: 'Starts a new board' },
  { label: 'Top picks', icon: (c) => <StarIcon color={c} size={16} strokeWidth={2} />, onPress: () => openExplore({ section: 'picks' }), hint: 'Opens your top picks in Explore' },
];

/** One sideways row of olive pills with small icons, each opening a part of Explore (or a new board). */
export function QuickChips({ width }: { width: number }) {
  // Four equal pills in one row, lined up with the search bar, so none is cut off (owner, 9 Dec 2026). On a phone
  // each is a short tile with the icon over the word; with room (iPad) the icon sits beside it.
  const gap = width < 360 ? 6 : 8;
  const each = Math.min(Math.floor((width - GUTTER * 2 - gap * 3) / 4), 190);
  const side = each >= 112;
  const small = each < 74;
  return (
    <View style={{ flexDirection: 'row', gap, paddingHorizontal: GUTTER }}>
      {CHIPS.map((c) => (
        <Pressable
          key={c.label}
          onPress={c.onPress}
          accessibilityRole="button"
          accessibilityLabel={c.label}
          accessibilityHint={c.hint}
          style={({ pressed }) => ({
            width: each,
            flexDirection: side ? 'row' : 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: side ? 7 : 4,
            minHeight: side ? 44 : 54,
            paddingHorizontal: small ? 3 : 6,
            paddingVertical: side ? 10 : 8,
            borderRadius: side ? radius.pill : 16,
            backgroundColor: colors.action,
            opacity: pressed ? 0.82 : 1,
            transform: [{ scale: pressed ? 0.97 : 1 }],
          })}
        >
          {c.icon(colors.onDark)}
          <Text numberOfLines={side ? 1 : 2} style={{ fontFamily: fonts.sansSemiBold, fontSize: side ? 14 : small ? 11.5 : 12.5, lineHeight: side ? 18 : small ? 14 : 16, color: colors.onDark, textAlign: 'center' }}>
            {c.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/** A small × in a card's corner. */
function Dismiss({ label, onPress, light = false }: { label: string; onPress: () => void; light?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={12} style={{ position: 'absolute', top: 10, right: 10, padding: 4, zIndex: 2 }}>
      <CloseIcon color={light ? colors.onDark : colors.muted} size={16} />
    </Pressable>
  );
}

/** How many people make a feed: the invite card shows until you follow this many. */
export const FRIENDS_GOAL = 5;

/**
 * "Covara is better with friends" (after Beli's "You have 4 invites left"): only while you follow fewer than five
 * people, with how far along you are, one Invite friends button and a ×.
 */
export function InviteCard({ following, onInvite, onDismiss }: { following: number; onInvite: () => void; onDismiss: () => void }) {
  const name = APP_NAME.charAt(0) + APP_NAME.slice(1).toLowerCase();
  const done = Math.min(following, FRIENDS_GOAL);
  return (
    <View style={{ marginHorizontal: GUTTER, padding: 18, paddingTop: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card }}>
      <Dismiss label="Hide this card" onPress={onDismiss} />
      <Text variant="subheading" accessibilityRole="header" style={{ paddingRight: 24 }}>
        {name} is better with friends
      </Text>
      <Text variant="small" style={{ marginTop: 2 }}>Follow {FRIENDS_GOAL} friends to fill your feed</Text>
      {/* How far along: five short bars, olive for each person you follow, and "2 of 5". */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, marginBottom: 14 }} accessibilityLabel={`${done} of ${FRIENDS_GOAL} friends`}>
        {Array.from({ length: FRIENDS_GOAL }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i < done ? colors.action : colors.line }} />
        ))}
        <Text variant="tiny" style={{ marginLeft: 4, color: colors.ink }}>
          {done} of {FRIENDS_GOAL}
        </Text>
      </View>
      <Button title="Invite friends" kind="dark" onPress={onInvite} />
    </View>
  );
}

/** One of the banner's little tilted stamps: your cover photo, else the place's own photo. */
function BannerStamp({ trip, tilt, size }: { trip: Trip; tilt: number; size: number }) {
  const cover = trip.photoPaths[0] ?? null;
  const uri = useTripPhoto(cover);
  const main = trip.stops[0];
  return <PhotoStamp uri={uri} photo={cover ? null : main ? photoForPlaceName(main.name, trip.id) : null} width={size} height={Math.round(size * 1.2)} tilt={tilt} />;
}

/**
 * "Your 2026 in postcards" (after Beli's "Your 2026 Plated"): a bold olive card in December and January, when you have
 * trips that year, with up to three of them as tilted stamps. Opens the year's page (app/year.tsx). × hides it for the year.
 */
export function YearBanner({ summary, onDismiss }: { summary: YearSummary; onDismiss: () => void }) {
  const stamps = [...summary.trips].sort((a, b) => b.score - a.score).slice(0, 3);
  const tilts = [-7, 5, -2];
  // Smaller stamps and words on a small phone, so "postcards" never breaks.
  const narrow = appWidth() < 360;
  const art = narrow ? 96 : 128;
  const size = fitWordSize('postcards', appWidth() - GUTTER * 2 - 40 - art, 28, 20);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/year', params: { y: String(summary.year) } })}
      accessibilityRole="link"
      accessibilityLabel={`Your ${summary.year} in postcards. ${bannerLine(summary)}. Open your year`}
      style={({ pressed }) => ({ marginHorizontal: GUTTER, borderRadius: radius.lg, backgroundColor: colors.action, overflow: 'hidden', opacity: pressed ? 0.92 : 1 })}
    >
      <Dismiss label={`Hide your ${summary.year}`} onPress={onDismiss} light />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 18, paddingLeft: 20, paddingRight: 12, gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.displayItalic, fontSize: size, lineHeight: Math.round(size * 1.15), color: colors.onDark }}>{summary.year} in postcards</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
            <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 15, lineHeight: 20, color: colors.onDark, flexShrink: 1 }}>{bannerLine(summary)}</Text>
            <ChevronIcon color={colors.onDark} size={14} />
          </View>
        </View>
        <View style={{ width: art, height: narrow ? 84 : 104, marginTop: 6 }}>
          {stamps.map((t, i) => (
            <View key={t.id} style={{ position: 'absolute', left: (narrow ? [0, 34, 16] : [0, 46, 22])[i], top: (narrow ? [4, 0, 24] : [6, 0, 30])[i], zIndex: [1, 2, 3][i] }}>
              <BannerStamp trip={t} tilt={tilts[i]} size={(i === 2 ? 66 : 58) * (narrow ? 0.8 : 1)} />
            </View>
          ))}
        </View>
      </View>
    </Pressable>
  );
}

/** "Featured collections" with See all (Explore's collections): a row of large photo cards with their titles on them. */
export function FeaturedCollections({ width }: { width: number }) {
  const tiles = collectionTiles();
  // Larger than Explore's tiles: about two and a bit to a phone's width, never huge on an iPad.
  const w = Math.min(Math.round((width - GUTTER * 2) * 0.46), 220);
  const h = Math.round(w * 1.18);
  return (
    <View>
      <SectionHeader action="See all" onAction={() => openExplore({ section: 'collections' })}>
        <AccentTitle before="Featured" accent="collections" variant="heading" />
      </SectionHeader>
      <Row gap={12}>
        {tiles.map((c) => (
          <Pressable key={c.id} onPress={() => router.push(`/collection/${c.id}`)} accessibilityRole="link" accessibilityLabel={c.title}>
            <PhotoTile photo={c.photo} style={{ width: w, height: h }}>
              <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14 }}>
                <Text {...fitLines(c.title)} style={{ fontFamily: fonts.displayBold, fontSize: fitWordSize(c.title, w - 28, 21, 15), lineHeight: Math.round(fitWordSize(c.title, w - 28, 21, 15) * 1.15), color: colors.onDark }}>
                  {c.title}
                </Text>
              </View>
            </PhotoTile>
          </Pressable>
        ))}
      </Row>
    </View>
  );
}

/** The feed with nothing in it yet: a friendly line and one way forward. */
export function EmptyFeed({ followsAnyone }: { followsAnyone: boolean }) {
  return (
    <View style={{ marginHorizontal: GUTTER, paddingVertical: 28, alignItems: 'center', gap: 6 }}>
      <Text variant="subheading" style={{ textAlign: 'center' }}>
        {followsAnyone ? 'Nothing new from your friends yet' : 'Your feed is quiet for now'}
      </Text>
      <Text variant="bodySoft" style={{ textAlign: 'center', maxWidth: 340 }}>
        {followsAnyone ? 'When the people you follow rate a trip, it lands here.' : 'Follow a few friends and their trips will land here, newest first.'}
      </Text>
      <Button title="Find friends" kind="outline" onPress={() => router.push('/find-friends')} style={{ marginTop: 12, alignSelf: 'center', paddingHorizontal: 28 }} />
    </View>
  );
}
