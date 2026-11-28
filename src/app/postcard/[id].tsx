import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Row } from '@/components/cards';
import { MapBackdrop, Postmark } from '@/components/FeedPostcards';
import { BedIcon, ForkIcon } from '@/components/Icons';
import { PhotoFill, PhotoTile, Shade } from '@/components/Photo';
import { ScoreStamp } from '@/components/ScoreStamp';
import { Text } from '@/components/Text';
import { TripActions } from '@/components/TripActions';
import { BackButton, Button, LoadFailed, Screen } from '@/components/ui';
import { colors, fonts, GUTTER, radius, appWidth } from '@/constants/theme';
import { MONTHS_LONG, MONTHS_SHORT } from '@/lib/bestTime';
import { fitLines, fitWordSize } from '@/lib/fit';
import { photoCount, tripPic, tripPlace, type FriendTrip } from '@/lib/friendTrips';
import { useFriendTrip } from '@/lib/friendsFeed';
import { findPlaceStay } from '@/lib/placeStays';
import { getPostcard } from '@/lib/postcards';
import { getPlace } from '@/lib/sample';
import { personHref } from '@/lib/samplePeople';
import { formatScore } from '@/lib/score';
import NotFound from '../+not-found';

/**
 * A friend's trip, opened from a postcard in the friends feed or from Postcards (owner, Nov 2026: "a beautiful,
 * editorial trip page that follows on naturally from the postcard"). Top to bottom:
 *  - the postcard's front as a big header (their photo, else the place's, else the travel map), with the place over it
 *    in serif (tap → the place), the score stamp and the month; it opens up gently as the page appears;
 *  - who: their face (→ profile) and one sentence ("Maya went as a couple · 6 nights · June 2026");
 *  - their words, big italic serif, the focus of the page;
 *  - the top tip as a small soft note (plain text, not italic);
 *  - "Where Maya stayed and ate": tappable cards (the stay → its page when we have one; restaurants → the place);
 *  - Like / Comment / Save; more of their photos when there are several;
 *  - one main button, "See Maya's whole trip", and two small links: the place and their profile.
 * Anything not filled in is simply left out. id = the Postcard's id, or the friend's trip id ("maya-hydra").
 */
export default function PostcardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const fromPostcard = getPostcard(id)?.trip ?? null;
  const loaded = useFriendTrip(fromPostcard ? undefined : id);
  const trip = fromPostcard ?? loaded.trip;
  if (!trip) return loaded.loading ? <Loading /> : loaded.error ? <LoadFailed message={loaded.error} onRetry={loaded.retry} /> : <NotFound />;
  return <TripPage trip={trip} />;
}

/** "Jun 2026" → "June 2026". */
function longMonth(month: string): string {
  const [m, y] = month.trim().split(/\s+/);
  const i = MONTHS_SHORT.findIndex((s) => s.toLowerCase() === (m ?? '').slice(0, 3).toLowerCase());
  return i >= 0 ? `${MONTHS_LONG[i]}${y ? ` ${y}` : ''}` : month;
}

/** Who they went with, as words that need no pronoun ("as a couple", "with friends"). */
const WITH: Record<string, string> = { solo: 'went solo', partner: 'went as a couple', friends: 'went with friends', family: 'went with family', work: 'went for work' };

/** "Maya went as a couple · 6 nights · June 2026 · would go back". */
function tripSentence(t: FriendTrip): string {
  const first = `${t.who} ${t.companions ? WITH[t.companions] : 'went'}`;
  return [first, t.nights ? `${t.nights} ${t.nights === 1 ? 'night' : 'nights'}` : null, longMonth(t.month), t.wouldReturn === true ? 'would go back' : t.wouldReturn === false ? 'wouldn’t go back' : null]
    .filter(Boolean)
    .join(' · ');
}

function TripPage({ trip }: { trip: FriendTrip }) {
  const insets = useSafeAreaInsets();
  const width = appWidth();
  const headerH = Math.round(Math.min(560, width * 1.18));
  const place = tripPlace(trip);
  const country = trip.country ?? trip.region.split(',').pop()?.trim() ?? trip.region;
  const cover = tripPic(trip, 0) ?? (getPlace(trip.slug)?.photo ? { photo: getPlace(trip.slug)!.photo! } : null);
  const nameSize = fitWordSize(place, width - GUTTER * 2 - 20, 46, 26);
  const quote = trip.quote ? trip.quote.replace(/^[“"]+|[”"]+$/g, '') : null;
  const tip = trip.tips[0]?.tip ?? null;
  const pics = Array.from({ length: photoCount(trip) }, (_, i) => tripPic(trip, i)!).slice(1);
  const profile = personHref(trip.who);
  const hasPlacePage = !!getPlace(trip.slug);
  // "Dalmatian coast, Croatia" under "Croatia" reads "Croatia, Dalmatian coast" (never the place twice).
  const where = trip.region
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && s.toLowerCase() !== place.toLowerCase())
    .join(', ');

  // Opening the postcard up: the header settles from a little smaller, the page fades in (quick, no bounce).
  const [open] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(open, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [open]);

  return (
    <Screen noTopInset>
      {/* The postcard's front, opened up */}
      <Animated.View style={{ opacity: open.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }), transform: [{ scale: open.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }}>
        <View style={{ minHeight: headerH, paddingTop: insets.top + 10, paddingBottom: 22, justifyContent: 'space-between', backgroundColor: colors.skySoft, overflow: 'hidden' }}>
          {cover ? (
            <>
              <PhotoFill {...cover} />
              <LinearGradient colors={['rgba(0,0,0,0.32)', 'transparent']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 140 }} />
              <Shade strength={0.62} />
            </>
          ) : (
            <MapBackdrop place={trip.place} country={country} width={width} height={headerH} />
          )}
          <View style={{ paddingHorizontal: GUTTER, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <BackButton onPhoto />
            <ScoreStamp score={trip.score} size="md" label={`${trip.who}’s score, ${formatScore(trip.score)} out of 10`} />
          </View>
          <View style={{ paddingHorizontal: GUTTER, gap: 6 }}>
            <Postmark month={trip.month} onPhoto={!!cover} size={56} />
            <Pressable
              disabled={!hasPlacePage}
              onPress={() => router.push(`/place/${trip.slug}`)}
              accessibilityRole={hasPlacePage ? 'link' : 'header'}
              accessibilityLabel={`${place}${where ? `, ${where}` : ''}${hasPlacePage ? `. More about ${place}` : ''}`}
            >
              <Text {...fitLines(place)} style={{ fontFamily: fonts.displayBold, fontSize: nameSize, lineHeight: Math.round(nameSize * 1.1), color: cover ? colors.onDark : colors.ink }}>
                {place}
                {!!where && <Text style={{ fontFamily: fonts.display, fontSize: Math.round(nameSize * 0.55), color: cover ? colors.onDark : colors.muted }}>, {where}</Text>}
              </Text>
            </Pressable>
          </View>
        </View>
      </Animated.View>

      <View style={{ paddingHorizontal: GUTTER, marginTop: 20, gap: 26 }}>
        {/* Who, in one sentence */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable disabled={!profile} onPress={() => router.push(profile as never)} accessibilityRole="link" accessibilityLabel={`${trip.who}. Open their profile`} hitSlop={6}>
            <Avatar face={trip.face} uri={trip.faceUrl} name={trip.who} size={44} />
          </Pressable>
          <Text variant="body" style={{ flex: 1, color: colors.ink }}>
            {tripSentence(trip)}
          </Text>
        </View>

        {/* Their words: the focus of the page */}
        {!!quote && (
          <Text accessibilityLabel={`${trip.who} wrote: ${quote}`} style={{ fontFamily: fonts.displayItalic, fontSize: quote.length > 140 ? 22 : 26, lineHeight: quote.length > 140 ? 31 : 36, color: colors.ink }}>
            “{quote}”
          </Text>
        )}

        {/* The top tip: a small, plain note */}
        {!!tip && (
          <View style={{ backgroundColor: colors.sageSoft, borderRadius: radius.md, padding: 14, gap: 4 }}>
            <Text variant="label" style={{ color: colors.olive }}>
              Top tip
            </Text>
            <Text variant="body" style={{ color: colors.ink }}>
              {tip}
            </Text>
          </View>
        )}

        {/* Where they stayed and ate */}
        {(!!trip.stay || trip.eats.length > 0) && (
          <View style={{ gap: 10 }}>
            <Text variant="subheading" accessibilityRole="header">
              Where {trip.who} {trip.stay && trip.eats.length ? 'stayed and ate' : trip.stay ? 'stayed' : 'ate'}
            </Text>
            {!!trip.stay && <StayCard trip={trip} />}
            {trip.eats.map((e) => (
              <SpotCard
                key={e.name}
                icon={<ForkIcon color={colors.accentDeep} size={18} />}
                tone={colors.blushSoft}
                name={e.name}
                line={[e.price, e.what].filter(Boolean).join(' · ') || 'Somewhere to eat'}
                score={e.from === trip.who ? e.score : null}
                href={hasPlacePage ? `/place/${trip.slug}` : null}
                a11yHint={hasPlacePage ? `Opens ${place}` : undefined}
              />
            ))}
          </View>
        )}

        <TripActions id={trip.id} who={trip.who} place={trip.place} slug={trip.slug} country={trip.country} />
      </View>

      {/* More of their photos */}
      {pics.length > 0 && (
        <View style={{ marginTop: 26 }}>
          <Row gap={12}>
            {pics.map((p, i) => (
              <PhotoTile key={i} {...p} style={{ width: Math.round(width * 0.62), height: Math.round(width * 0.78) }} shade={false} />
            ))}
          </Row>
        </View>
      )}

      <View style={{ paddingHorizontal: GUTTER, marginTop: 28, gap: 14, alignItems: 'center' }}>
        <Button title={`See ${trip.who}’s whole trip`} kind="dark" onPress={() => router.push(`/friend-trip/${trip.id}`)} style={{ alignSelf: 'stretch' }} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 22, rowGap: 8 }}>
          {hasPlacePage && (
            <Pressable onPress={() => router.push(`/place/${trip.slug}`)} accessibilityRole="link" hitSlop={8}>
              <Text variant="link">More about {place} →</Text>
            </Pressable>
          )}
          {!!profile && (
            <Pressable onPress={() => router.push(profile as never)} accessibilityRole="link" hitSlop={8}>
              <Text variant="link">{trip.who}’s profile →</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Screen>
  );
}

/** Where they stayed: type, their score, and "Would stay again"; opens its page when we have one. */
function StayCard({ trip }: { trip: FriendTrip }) {
  const stay = trip.stay!;
  const page = trip.slug ? findPlaceStay(trip.slug, stay.name) : null;
  const line = [stay.type, stay.wouldReturn === true ? 'would stay again' : stay.wouldReturn === false ? 'wouldn’t stay again' : null].filter(Boolean).join(' · ');
  return (
    <SpotCard
      icon={<BedIcon color={colors.olive} size={18} />}
      tone={colors.sageSoft}
      name={stay.name}
      line={line || 'Where they stayed'}
      score={stay.score}
      href={page ? { pathname: '/stay/[slug]', params: { slug: trip.slug, name: page.name } } : null}
      a11yHint={page ? 'Opens its page' : undefined}
    />
  );
}

/** A place they stayed or ate: an icon, the name, a line, and their score; tappable when it leads somewhere. */
function SpotCard({ icon, tone, name, line, score, href, a11yHint }: { icon: React.ReactNode; tone: string; name: string; line: string; score: number | null; href: string | { pathname: '/stay/[slug]'; params: { slug: string; name: string } } | null; a11yHint?: string }) {
  return (
    <Pressable
      disabled={!href}
      onPress={() => href && router.push(href as never)}
      accessibilityRole={href ? 'link' : 'text'}
      accessibilityLabel={[name, line, score != null ? `${formatScore(score)} out of 10` : null].filter(Boolean).join(', ')}
      accessibilityHint={a11yHint}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.sand : colors.card })}
    >
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text variant="strong" numberOfLines={2}>
          {name}
        </Text>
        <Text variant="tiny" numberOfLines={2}>
          {line}
        </Text>
      </View>
      {score != null && <ScoreStamp score={score} size="sm" label={`${formatScore(score)} out of 10`} />}
      {!!href && <Text style={{ color: colors.accentText, fontFamily: fonts.sansSemiBold, fontSize: 16 }}>›</Text>}
    </Pressable>
  );
}

function Loading() {
  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 12, gap: 40 }}>
        <BackButton />
        <ActivityIndicator color={colors.accent} />
      </View>
    </Screen>
  );
}
