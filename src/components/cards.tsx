import { router } from 'expo-router';
import { Pressable, ScrollView, View, type ViewStyle } from 'react-native';

import { colors, fonts, GUTTER, radius } from '@/constants/theme';
import { formatScore } from '@/lib/score';
import { getPlace, type BoardItem, type RowItem, type TasteItem } from '@/lib/sample';
import { useTaste } from '@/lib/taste';
import { Avatar } from './Avatar';
import { PhotoTile } from './Photo';
import { ScoreStamp } from './ScoreStamp';
import { Text } from './Text';
import { tripPlace } from '@/lib/friendTrips';
import { useFriendTrip } from '@/lib/friendsFeed';
import { personHref } from '@/lib/samplePeople';
import { FlipCard, PostcardFront } from './FeedPostcards';
import { friendTripItem } from './profile';

const openPlace = (slug: string | null, topic?: string) => slug && router.push(topic ? { pathname: '/place/[slug]', params: { slug, topic } } : `/place/${slug}`);

/** Your personal score for a sample place (falls back to the card's own score). */
function usePersonalScore(slug: string | null, fallback: number | undefined) {
  const t = useTaste();
  const r = slug ? t.forSlug(slug) : null;
  return { score: r?.score ?? fallback ?? null };
}

/** A sideways-scrolling row of cards with the screen's side padding. */
export function Row({ children, gap = 12 }: { children: React.ReactNode; gap?: number }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap, paddingHorizontal: GUTTER }}>
      {children}
    </ScrollView>
  );
}

/** Pill badge on a photo ("#1", "Eat"): white, or terracotta with `accent`. */
export function PhotoBadge({ text, style, accent = false }: { text: string; style?: ViewStyle; accent?: boolean }) {
  return (
    <View style={[{ backgroundColor: accent ? colors.action : 'rgba(255,255,255,0.94)', borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 }, style]}>
      <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 11, color: accent ? colors.onDark : colors.ink }}>{text}</Text>
    </View>
  );
}

/** Portrait photo with the name written on it (Where's trending, Trending this month). */
export function TrendCard({ item, width = 150, height = 190 }: { item: RowItem; width?: number; height?: number }) {
  return (
    <Pressable onPress={() => openPlace(item.slug)} accessibilityRole="link" accessibilityLabel={`${item.rank} ${item.name}, ${item.sub}`} style={{ width }}>
      <PhotoTile photo={item.photo} style={{ width, height }}>
        {!!item.rank && <PhotoBadge text={item.rank} accent style={{ position: 'absolute', top: 10, left: 10 }} />}
        <View style={{ position: 'absolute', left: 12, right: 12, bottom: 12 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 19, lineHeight: 22, color: colors.onDark }}>{item.name}</Text>
          {item.score == null && width <= 160 && (
            <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.onDark, opacity: 0.9 }}>{item.sub}</Text>
          )}
        </View>
      </PhotoTile>
      {width > 160 && (
        <Text variant="tiny" style={{ marginTop: 6, color: colors.accentText }}>
          {item.sub}
        </Text>
      )}
    </Pressable>
  );
}

/** Photo with a score stamp, name and a line below (Island escapes, Weekends away…). */
export function PlaceCard({ item, width = 200, height = 220 }: { item: RowItem; width?: number; height?: number }) {
  const { score } = usePersonalScore(item.slug, item.score);
  return (
    <Pressable onPress={() => openPlace(item.slug, item.topic)} accessibilityRole="link" accessibilityLabel={`${item.name}, ${item.sub}`} style={{ width }}>
      <PhotoTile photo={item.photo} style={{ width, height }} shade={false}>
        {score != null && (
          <View style={{ position: 'absolute', top: 8, right: 8 }}>
            <ScoreStamp score={score} size="sm" />
          </View>
        )}
      </PhotoTile>
      <Text variant="subheading" style={{ marginTop: 8 }}>
        {item.name}
      </Text>
      <Text variant="tiny">{item.sub}</Text>
    </Pressable>
  );
}

/** "Made for your taste": a thing to eat, drink, do or stay, with why it's picked. */
export function TasteCard({ item, width = 220 }: { item: TasteItem; width?: number }) {
  const t = useTaste();
  // Judged on the thing itself (friends who went, and how much you go for this kind of thing),
  // not on places you've saved.
  const { score, note } = t.forItem(item);
  return (
    <Pressable onPress={() => openPlace(item.slug)} accessibilityRole="link" accessibilityLabel={`${item.kind}: ${item.name}, ${formatScore(score)} out of 10. ${note}`} style={{ width }}>
      <PhotoTile photo={item.photo} style={{ width, height: 160 }} shade={false}>
        <PhotoBadge text={item.kind} style={{ position: 'absolute', top: 10, left: 10 }} />
        <View style={{ position: 'absolute', top: 8, right: 8 }}>
          <ScoreStamp score={score} size="sm" />
        </View>
      </PhotoTile>
      <Text variant="subheading" style={{ marginTop: 8 }}>
        {item.name}
      </Text>
      <Text variant="tiny" style={{ color: colors.accentText, marginTop: 1 }}>
        {item.where}
      </Text>
      <Text variant="tiny" style={{ marginTop: 4, color: colors.ink }}>
        ✦ {note}
      </Text>
    </Pressable>
  );
}

/** A tile on the Explore board (masonry style). */
export function BoardTile({ item, height }: { item: BoardItem & { href?: string }; height: number }) {
  const isPlace = item.kind === 'place';
  const { score } = usePersonalScore(isPlace ? item.slug : null, item.score);
  return (
    <Pressable
      onPress={() => (item.href ? router.push(item.href as never) : openPlace(item.slug))}
      accessibilityRole={item.slug || item.href ? 'link' : undefined}
      accessibilityLabel={`${item.kind === 'place' ? '' : `${item.kind}: `}${item.name}. ${item.sub}`}
      style={{ marginBottom: 14 }}
    >
      <PhotoTile photo={item.photo} style={{ height, borderRadius: radius.md }} shade={false}>
        {isPlace && score != null ? (
          <View style={{ position: 'absolute', top: 8, left: 8 }}>
            <ScoreStamp score={score} size="sm" />
          </View>
        ) : (
          <PhotoBadge text={item.kind} style={{ position: 'absolute', top: 8, left: 8 }} />
        )}
      </PhotoTile>
      <Text variant="strong" style={{ marginTop: 6 }}>
        {item.name}
      </Text>
      <Text variant="tiny">{item.sub}</Text>
    </Pressable>
  );
}

/**
 * A friend's trip you saved. In Saved it's the postcard, which turns over where it is (owner, 1 Dec 2026: the separate
 * trip page was retired), with their face and name under it (→ their profile). `square` is the small card in your
 * profile's boards row, which opens Saved.
 */
export function SavedTripCard({ id, width = 160, square = false }: { id: string; width?: number; /** As tall as it's wide (a profile's boards row, where every card matches). */ square?: boolean }) {
  const { trip } = useFriendTrip(id);
  if (!trip) return null;
  const real = 'real' in trip && trip.real ? trip : null;
  const profile = real ? `/user/${real.ownerId}` : personHref(trip.who);
  const label = `${trip.who}'s ${tripPlace(trip)} trip, ${trip.month}, ${formatScore(trip.score)} out of 10`;
  if (square) {
    return (
      <Pressable onPress={() => router.push('/saved')} accessibilityRole="link" accessibilityLabel={`${label}. Open Saved`} style={{ width }}>
        <PostcardFront item={friendTripItem(trip)} width={width} height={width} compact stamp />
        <Text variant="strong" numberOfLines={1} style={{ marginTop: 8 }}>
          {trip.who}’s trip
        </Text>
      </Pressable>
    );
  }
  return (
    <View style={{ width, gap: 8 }}>
      <FlipCard item={friendTripItem(trip)} width={width} height={Math.round(width * 1.15)} compact hint={false} onPlace={getPlace(trip.slug) ? () => router.push(`/place/${trip.slug}`) : undefined} />
      <Pressable disabled={!profile} onPress={() => profile && router.push(profile as never)} accessibilityRole={profile ? 'link' : 'text'} accessibilityLabel={profile ? `${trip.who}. Open their profile` : trip.who} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
        <Avatar face={trip.face} uri={trip.faceUrl} name={trip.who} size={22} />
        <Text variant="small" numberOfLines={1} style={{ color: colors.ink, flexShrink: 1 }}>
          {trip.who}
        </Text>
      </Pressable>
    </View>
  );
}
