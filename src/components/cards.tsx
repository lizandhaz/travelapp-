import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, View, type ViewStyle } from 'react-native';

import { colors, fonts, GUTTER, radius, appWidth } from '@/constants/theme';
import type { BoardItem, FeedItem, RowItem, TasteItem } from '@/lib/sample';
import { useTaste } from '@/lib/taste';
import { fitLines, fitWordSize } from '@/lib/fit';
import { Avatar } from './Avatar';
import { MonthPill } from './MonthPill';
import { PhotoFill, PhotoTile, Shade } from './Photo';
import { ScoreStamp } from './ScoreStamp';
import { Text } from './Text';
import { Card, ExampleTag } from './ui';
import { TripActions } from './TripActions';
import { friendTripId, tripPic, tripPlace } from '@/lib/friendTrips';
import { personHref } from '@/lib/samplePeople';
import { useFriendTrip } from '@/lib/friendsFeed';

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
    <View style={[{ backgroundColor: accent ? colors.action : 'rgba(255,255,255,0.94)', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 }, style]}>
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
    <Pressable onPress={() => openPlace(item.slug)} accessibilityRole="link" accessibilityLabel={`${item.kind}: ${item.name}, ${score.toFixed(1)} out of 10. ${note}`} style={{ width }}>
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

/** One friend's trip in the Friends feed: the trip postcard, with who posted it and Like / Comment / Save. */
export function FeedCard({ item }: { item: FeedItem }) {
  // Opens as a postcard first, like a Postcard (owner, Nov 2026); their whole trip is below it.
  const id = item.id ?? friendTripId(item);
  const label = `${item.who}'s ${item.place} trip, ${item.month}${item.posted ? `, posted ${item.posted.toLowerCase()}` : ''}. ${item.score.toFixed(1)} out of 10. Open their postcard`;
  return (
    <TripPostcard
      item={item}
      width={appWidth() - GUTTER * 2}
      onPress={() => router.push(`/postcard/${id}`)}
      accessibilityLabel={label}
      example={!item.id}
      actions={<TripActions id={id} who={item.who} place={item.place} slug={item.slug} country={item.country} />}
    />
  );
}

/**
 * A trip as a postcard: the look of the Friends feed, shared by the feed and every profile's trips (owner, Nov 2026:
 * "the same style as the postcards in the friends feed"). With photos: a big photo with the month, place and score
 * stamp, then their words and the stay on a sage strip. Without: a cream mini postcard (no "Greetings from", too
 * cheesy) with the place in italic, the score as a tilted stamp, and their words left of the middle line and the stay
 * on the right. `who` shows who posted it (the feed); profiles leave it off, as it's their page. `actions` goes at the
 * bottom (Like / Comment / Save in the feed).
 */
export function TripPostcard({
  item,
  width,
  onPress,
  accessibilityLabel,
  who = true,
  example = false,
  actions,
  more = 'Their trip →',
}: {
  item: FeedItem;
  width: number;
  onPress: () => void;
  accessibilityLabel: string;
  who?: boolean;
  example?: boolean;
  actions?: React.ReactNode;
  /** The little link by the stay ("Their trip →"; "Your trip →" on You). */
  more?: string;
}) {
  const hasPhoto = !!(item.photoUri || item.photo);
  // The place name shrinks so a long word fits beside the score stamp (card minus padding and stamp).
  const feedSize = fitWordSize(item.place, width - 36 - 70, 34, 20);
  // The feed's photo is 380 tall at full width; smaller cards (profiles) keep the same shape.
  const photoHeight = Math.round(Math.min(380, width * 1.08));
  const quote = item.quote ? item.quote.replace(/^[“"]+|[”"]+$/g, '') : null;
  const profile = (onPhoto: boolean) =>
    who ? (
      <>
        <Pressable disabled={!personHref(item.who)} onPress={() => router.push(personHref(item.who) as never)} accessibilityRole="link" accessibilityLabel={`${item.who}. Open their profile`} hitSlop={6} style={onPhoto ? { borderWidth: 2, borderColor: colors.onDark, borderRadius: 22 } : undefined}>
          <Avatar face={item.face} uri={item.faceUri} name={item.who} size={36} />
        </Pressable>
        <Text style={{ flex: 1, fontFamily: fonts.sansSemiBold, fontSize: 15, color: onPhoto ? colors.onDark : colors.ink }}>
          {item.who}
          {!!item.posted && <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: onPhoto ? colors.onDark : colors.muted }}> · {item.posted}</Text>}
        </Text>
      </>
    ) : (
      <View style={{ flex: 1 }} />
    );
  return (
    <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={accessibilityLabel} style={({ pressed }) => [{ width }, pressed && { opacity: 0.92 }]}>
      <Card>
        {hasPhoto ? (
          <View style={{ height: photoHeight }}>
            <PhotoFill photo={item.photo} uri={item.photoUri} />
            <LinearGradient colors={['rgba(0,0,0,0.38)', 'transparent']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 110 }} />
            <Shade strength={0.6} />
            <View style={{ position: 'absolute', top: 14, left: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {profile(true)}
              {example && <ExampleTag onPhoto />}
              <MonthPill month={item.month} onPhoto />
            </View>
            <View style={{ position: 'absolute', left: 18, right: 18, bottom: 18, flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text {...fitLines(item.place)} style={{ fontFamily: fonts.displayBold, fontSize: feedSize, lineHeight: Math.round(feedSize * 1.12), color: colors.onDark }}>{item.place}</Text>
                <Text variant="label" style={{ color: colors.onDark, marginTop: 2 }}>
                  {item.region}
                </Text>
              </View>
              <ScoreStamp score={item.score} size="md" label="Destination" />
            </View>
          </View>
        ) : (
          <View style={{ backgroundColor: colors.cream, padding: 16, gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {profile(false)}
              {example && <ExampleTag />}
              <MonthPill month={item.month} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text {...fitLines(item.place)} style={{ fontFamily: fonts.displayItalic, fontSize: feedSize + 4, lineHeight: Math.round((feedSize + 4) * 1.1), color: colors.ink }}>
                  {item.place}
                </Text>
                <Text variant="label" style={{ marginTop: 2 }}>
                  {item.region}
                </Text>
              </View>
              <View style={{ transform: [{ rotate: '4deg' }], marginTop: 4 }}>
                <ScoreStamp score={item.score} size="md" label="Destination" />
              </View>
            </View>
            {(!!quote || !!item.stayName) && (
              <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 14 }}>
                {!!quote && (
                  <Text numberOfLines={who ? undefined : 5} style={{ flex: 1.1, fontFamily: fonts.displayItalic, fontSize: 17, lineHeight: 24, color: colors.ink, paddingRight: item.stayName ? 14 : 0 }}>
                    “{quote}”
                  </Text>
                )}
                {!!quote && !!item.stayName && <View style={{ width: 1, backgroundColor: colors.line }} />}
                {!!item.stayName && (
                  <View style={{ flex: 1, paddingLeft: quote ? 14 : 0, gap: 3 }}>
                    <Text variant="label" style={{ fontSize: 10 }}>
                      Stayed at
                    </Text>
                    <Text variant="strong" style={{ fontSize: 14.5, lineHeight: 19 }}>
                      {item.stayName}
                    </Text>
                    {!!item.stayType && <Text variant="tiny">{item.stayType}</Text>}
                    <Text variant="small" style={{ color: colors.accentText, marginTop: 6 }}>
                      {more}
                    </Text>
                  </View>
                )}
              </View>
            )}
            {actions}
          </View>
        )}
        {hasPhoto && (!!quote || !!item.stayName || !!actions) && (
          <View style={{ padding: 16, gap: 14 }}>
            {!!quote && (
              <Text variant="quote" numberOfLines={who ? undefined : 4}>
                {item.quote}
              </Text>
            )}
            {!!item.stayName && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.sageSoft, borderRadius: radius.md, padding: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text variant="label" style={{ fontSize: 10 }}>
                    Stayed at{item.stayType ? ` · ${item.stayType}` : ''}
                  </Text>
                  <Text variant="strong" numberOfLines={1} style={{ fontSize: 15 }}>
                    {item.stayName}
                  </Text>
                </View>
                <Text variant="small" style={{ color: colors.accentText }}>
                  {more}
                </Text>
              </View>
            )}
            {actions}
          </View>
        )}
      </Card>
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

/** A friend's trip you've saved: their photo (or soft blush with the place), "Maya's Hydra trip", month and score. */
export function SavedTripCard({ id, width = 160, square = false }: { id: string; width?: number; /** As tall as it's wide (a profile's boards row, where every card matches). */ square?: boolean }) {
  const { trip } = useFriendTrip(id);
  if (!trip) return null;
  const cover = tripPic(trip, 0);
  const height = square ? width : Math.round(width * 1.15);
  return (
    <Pressable
      onPress={() => router.push(`/friend-trip/${id}`)}
      accessibilityRole="link"
      accessibilityLabel={`${trip.who}'s ${tripPlace(trip)} trip, ${trip.month}, ${trip.score.toFixed(1)} out of 10`}
      style={{ width }}
    >
      <View style={{ width, height, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.sand }}>
        {cover ? (
          <>
            <PhotoFill {...cover} />
            <Shade strength={0.5} />
          </>
        ) : (
          // No photos: soft blush with the place in big type, like a feed post without photos.
          <View style={{ position: 'absolute', inset: 0, backgroundColor: colors.blushSoft, justifyContent: 'center', paddingHorizontal: 12 }}>
            <Text {...fitLines(tripPlace(trip))} style={{ fontFamily: fonts.displayItalic, fontSize: fitWordSize(tripPlace(trip), width - 24, 28, 16), color: colors.ink }}>
              {tripPlace(trip)}
            </Text>
          </View>
        )}
        <View style={{ position: 'absolute', top: 8, right: 8 }}>
          <ScoreStamp score={trip.score} size="sm" />
        </View>
        <View style={{ position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Avatar face={trip.face} uri={trip.faceUrl} name={trip.who} size={24} />
          <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 12, color: cover ? colors.onDark : colors.ink }}>{trip.who}</Text>
        </View>
      </View>
      <Text variant="strong" numberOfLines={1} style={{ marginTop: 8 }}>
        {trip.who}’s {tripPlace(trip)} trip
      </Text>
      <Text variant="tiny">{trip.month}</Text>
    </Pressable>
  );
}
