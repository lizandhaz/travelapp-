import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AreaMap } from './AreaMap';
import { Avatar } from './Avatar';
import { MapBackdrop, Postmark } from './FeedPostcards';
import { BedIcon, CompassIcon, ForkIcon } from './Icons';
import { WantToGoButton } from './lists';
import { PhotoFill, Shade } from './Photo';
import { SafetySheet } from './SafetySheet';
import { ScoreStamp } from './ScoreStamp';
import { Text } from './Text';
import { CommentsPreview, TripActions } from './TripActions';
import { TripPeople } from './TripPeople';
import { BackButton, Button } from './ui';
import { colors, fonts, GUTTER, radius, appWidth } from '@/constants/theme';
import { fitLines, fitWordSize } from '@/lib/fit';
import { photoCount, tripPic, tripPlace, type FriendTrip } from '@/lib/friendTrips';
import type { RealFriendTrip } from '@/lib/friendsFeed';
import { plain } from '@/lib/knownPlaces';
import { photos, type PhotoName } from '@/lib/photos';
import { placeMaps, type MapPin } from '@/lib/placeMaps';
import { findPlaceStay } from '@/lib/placeStays';
import { getPlace, photoForActivity } from '@/lib/sample';
import { personHref } from '@/lib/samplePeople';
import { formatScore } from '@/lib/score';
import { useWantToGo } from '@/lib/useWantToGo';

type Pic = { photo?: PhotoName; uri?: string };

/** Who they went with, as words that need no pronoun. */
const WITH: Record<string, string> = { solo: 'solo', partner: 'as a couple', friends: 'with friends', family: 'with family', work: 'for work' };

/** "Maya · as a couple · 6 nights · would go back". */
function howLine(t: FriendTrip): string {
  return [
    t.who,
    t.companions ? WITH[t.companions] : null,
    t.nights ? `${t.nights} ${t.nights === 1 ? 'night' : 'nights'}` : null,
    t.wouldReturn === true ? 'would go back' : t.wouldReturn === false ? 'wouldn’t go back' : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/**
 * A friend's whole trip as a travel story (owner, Nov 2026: "tell the story of the trip… like a magazine travel story
 * rather than a list of blocks"). Opened from a postcard in the feed, from Postcards, from Saved and from profiles.
 * Top to bottom: the photo header (back button, postmark, the place in serif with the country as a small spaced label,
 * their score stamp over the bottom edge); who and how in one line, with Like / Comment / Save; their words, signed;
 * their photos (tap for full screen); Stay / Eat / Do as a light list (small photo, their note, a small score; each
 * opens its place or stay); a small map of their places; "Know before you go" (every tip, as quiet notes); Want to go and
 * Save to a board; the latest comments; small links to the place and their profile. Empty sections are left out.
 * (No "plan a trip like this": the app is for trips you've been on, product rule 6.)
 */
export function TripStory({ trip }: { trip: FriendTrip | RealFriendTrip }) {
  const insets = useSafeAreaInsets();
  const width = appWidth();
  const headerH = Math.round(Math.min(560, width * 1.12));
  const place = tripPlace(trip);
  const country = trip.country ?? trip.region.split(',').pop()?.trim() ?? trip.region;
  const page = getPlace(trip.slug);
  const pics: Pic[] = Array.from({ length: photoCount(trip) }, (_, i) => tripPic(trip, i)!).filter(Boolean);
  const cover: Pic | null = pics[0] ?? (page?.photo ? { photo: page.photo } : null);
  const nameSize = fitWordSize(place, width - GUTTER * 2 - 100, 54, 28);
  const quote = trip.quote ? trip.quote.replace(/^[“"]+|[”"]+$/g, '') : null;
  const tips = trip.tips.map((t) => t.tip).filter(Boolean);
  const real = 'real' in trip ? (trip as RealFriendTrip) : null;
  const profileHref = real ? { pathname: '/user/[id]' as const, params: { id: String(real.ownerId) } } : personHref(trip.who);
  const label = trip.region
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && s.toLowerCase() !== place.toLowerCase())
    .join(', ');
  const [viewer, setViewer] = useState<number | null>(null);
  const [safety, setSafety] = useState(false);

  // Opening the postcard up: the header settles from a little smaller as the page appears (quick, no bounce).
  const [open] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(open, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [open]);

  return (
    <>
      {/* ── 1. The photo, like the postcard's front ── */}
      <Animated.View style={{ zIndex: 2, opacity: open.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }), transform: [{ scale: open.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) }] }}>
        <View style={{ height: headerH, backgroundColor: colors.skySoft, overflow: 'hidden' }}>
          {cover ? (
            <Pressable onPress={() => pics.length && setViewer(0)} disabled={!pics.length} style={{ position: 'absolute', inset: 0 }} accessibilityRole={pics.length ? 'imagebutton' : 'image'} accessibilityLabel={`${trip.who}’s photo of ${place}${pics.length ? '. Open full screen' : ''}`}>
              <PhotoFill {...cover} />
              <LinearGradient colors={['rgba(0,0,0,0.35)', 'transparent']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 150 }} />
              <Shade strength={0.6} />
            </Pressable>
          ) : (
            <MapBackdrop place={trip.place} country={country} width={width} height={headerH} />
          )}
          <View style={{ position: 'absolute', top: insets.top + 10, left: GUTTER, right: GUTTER, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <BackButton onPhoto />
            <View style={{ paddingTop: 10 }}>
              <Postmark month={trip.month} onPhoto={!!cover} size={56} />
            </View>
          </View>
          <View style={{ position: 'absolute', left: GUTTER, right: GUTTER + 96, bottom: 26 }}>
            <Pressable disabled={!page} onPress={() => router.push(`/place/${trip.slug}`)} accessibilityRole={page ? 'link' : 'header'} accessibilityLabel={`${place}${label ? `, ${label}` : ''}${page ? `. More about ${place}` : ''}`}>
              <Text {...fitLines(place)} style={{ fontFamily: fonts.displayBold, fontSize: nameSize, lineHeight: Math.round(nameSize * 1.06), color: cover ? colors.onDark : colors.ink }}>
                {place}
              </Text>
              {!!label && (
                <Text variant="label" style={{ color: cover ? colors.onDark : colors.muted, letterSpacing: 2.4, marginTop: 4 }}>
                  {label}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
        {/* Their score as a stamp stuck over the photo's bottom edge */}
        <View style={{ position: 'absolute', right: GUTTER, bottom: -34, transform: [{ rotate: '5deg' }] }}>
          <ScoreStamp score={trip.score} size="lg" label={`${trip.who}’s score, ${formatScore(trip.score)} out of 10`} />
        </View>
      </Animated.View>

      {/* ── 2. Who and how, with Like / Comment / Save ── */}
      {/* Starts just below the stamp, so the line has the whole width */}
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 50, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable disabled={!profileHref} onPress={() => router.push(profileHref as never)} accessibilityRole="link" accessibilityLabel={`${trip.who}. Open their profile`} hitSlop={6}>
            <Avatar face={trip.face} uri={trip.faceUrl} name={trip.who} size={38} />
          </Pressable>
          <Text variant="small" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ flex: 1, color: colors.ink, fontFamily: fonts.sansMedium }}>
            {howLine(trip)}
          </Text>
        </View>
        {!!trip.alsoVisited?.length && (
          <Text variant="tiny" style={{ marginLeft: 48 }}>
            Also {trip.alsoVisited.map((s) => s.name).join(', ')}
          </Text>
        )}
      </View>
      <View style={{ paddingHorizontal: GUTTER, marginTop: 14, gap: 12 }}>
        <TripActions id={trip.id} who={trip.who} place={trip.place} slug={trip.slug} country={trip.country} />
        <TripPeople tripId={trip.id} />
      </View>

      {/* ── 3. Their words ── */}
      {!!quote && (
        <View style={{ paddingHorizontal: GUTTER, marginTop: 40, gap: 12 }}>
          <Text accessibilityLabel={`${trip.who} wrote: ${quote}`} style={{ fontFamily: fonts.displayItalic, fontSize: quote.length > 140 ? 23 : 28, lineHeight: quote.length > 140 ? 32 : 38, color: colors.ink }}>
            “{quote}”
          </Text>
          <Text style={{ fontFamily: fonts.displayItalic, fontSize: 18, color: colors.accentText }}>— {trip.who}</Text>
        </View>
      )}

      {/* ── 4. Their photos ── */}
      {pics.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 40 }} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 10 }}>
          {pics.map((p, i) => (
            <Pressable key={i} onPress={() => setViewer(i)} accessibilityRole="imagebutton" accessibilityLabel={`Photo ${i + 1} of ${pics.length}. Open full screen`}>
              <View style={{ width: i === 0 ? Math.round(width * 0.7) : Math.round(width * 0.5), height: Math.round(width * 0.62), borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.sand }}>
                <PhotoFill {...p} />
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {/* ── 5. Stay / Eat / Do ── */}
      <Picks trip={trip} place={place} />

      {/* ── 6. A small map of their places ── */}
      <PicksMap trip={trip} width={width - GUTTER * 2} />

      {/* ── 7. Know before you go ── */}
      {tips.length > 0 && (
        <View style={{ paddingHorizontal: GUTTER, marginTop: 40, gap: 12 }}>
          <Text variant="label" accessibilityRole="header">
            Know before you go
          </Text>
          {tips.map((tip, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 12, paddingVertical: 4 }}>
              <Text style={{ fontFamily: fonts.displayItalic, fontSize: 20, lineHeight: 24, color: colors.accent, width: 18 }}>{i + 1}</Text>
              <Text style={{ flex: 1, fontFamily: fonts.displayItalic, fontSize: 16.5, lineHeight: 24, color: colors.muted }}>{tip}</Text>
            </View>
          ))}
        </View>
      )}

      {/* ── 8. Act on it ── */}
      <ActOnIt trip={trip} place={place} country={country} hasPage={!!page} />

      {/* ── 9. Comments ── */}
      <View style={{ paddingHorizontal: GUTTER, marginTop: 36, paddingTop: 22, borderTopWidth: 1, borderTopColor: colors.line, gap: 4 }}>
        <Text variant="label" accessibilityRole="header" style={{ marginBottom: 8 }}>
          Comments
        </Text>
        <CommentsPreview id={trip.id} who={trip.who} />
      </View>

      {/* ── 10. More ── */}
      <View style={{ paddingHorizontal: GUTTER, marginTop: 30, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 22, rowGap: 8 }}>
        {!!page && (
          <Pressable onPress={() => router.push(`/place/${trip.slug}`)} accessibilityRole="link" hitSlop={8}>
            <Text variant="link">More about {place} →</Text>
          </Pressable>
        )}
        {!!profileHref && (
          <Pressable onPress={() => router.push(profileHref as never)} accessibilityRole="link" hitSlop={8}>
            <Text variant="link">{trip.who}’s profile →</Text>
          </Pressable>
        )}
      </View>
      {real ? (
        <>
          <Pressable onPress={() => setSafety(true)} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center', marginTop: 22 }}>
            <Text variant="tiny" style={{ textDecorationLine: 'underline' }}>
              Report this trip or block {trip.who}
            </Text>
          </Pressable>
          <SafetySheet target={{ userId: String(real.ownerId), tripId: trip.id, name: trip.who }} visible={safety} onClose={() => setSafety(false)} onBlocked={() => router.back()} />
        </>
      ) : (
        <Text variant="tiny" style={{ textAlign: 'center', marginTop: 18, paddingHorizontal: GUTTER }}>
          Example trip. Your friends’ real trips show once you follow them.
        </Text>
      )}

      <PhotoViewer pics={pics} index={viewer} onClose={() => setViewer(null)} />
    </>
  );
}

type PickRow = { key: string; name: string; note: string | null; score: number | null; photo: PhotoName | null; icon: React.ReactNode; href: unknown; gem?: boolean };

/** Where they stayed, ate and what they did: a light list under small coloured headings, each row opening its place. */
function Picks({ trip, place }: { trip: FriendTrip; place: string }) {
  const placeHref = getPlace(trip.slug) ? `/place/${trip.slug}` : null;
  const stayPage = trip.stay && trip.slug ? findPlaceStay(trip.slug, trip.stay.name) : null;
  const groups: { key: string; label: string; dot: string; rows: PickRow[] }[] = [
    {
      key: 'stay',
      label: 'Stay',
      dot: colors.olive,
      rows: trip.stay
        ? [
            {
              key: trip.stay.name,
              name: trip.stay.name,
              note: [trip.stay.type, trip.stay.sub?.split(' · ').filter((x) => !/ stayed$|^from £/.test(x)).join(' · '), trip.stay.wouldReturn === true ? 'would stay again' : trip.stay.wouldReturn === false ? 'wouldn’t stay again' : null].filter(Boolean).join(' · ') || null,
              score: trip.stay.score,
              photo: trip.stay.photo,
              icon: <BedIcon color={colors.olive} size={18} />,
              href: stayPage ? { pathname: '/stay/[slug]', params: { slug: trip.slug, name: stayPage.name } } : placeHref,
            },
          ]
        : [],
    },
    {
      key: 'eat',
      label: 'Eat',
      dot: colors.accent,
      rows: trip.eats.map((e) => ({ key: e.name, name: e.name, note: [e.what, e.price].filter(Boolean).join(' · ') || null, score: e.from === trip.who || e.from == null ? e.score : null, photo: e.photo, icon: <ForkIcon color={colors.accentDeep} size={18} />, href: placeHref })),
    },
    {
      key: 'do',
      label: 'Do',
      dot: colors.ink,
      rows: trip.dos.map((d) => ({ key: d.name, name: d.name, note: d.what, score: null, photo: photoForActivity(d), icon: <CompassIcon color={colors.ink} size={18} />, href: placeHref, gem: d.gem })),
    },
  ].filter((g) => g.rows.length > 0);
  if (!groups.length) return null;
  return (
    <View style={{ paddingHorizontal: GUTTER, marginTop: 44, gap: 26 }}>
      <Text style={{ fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: colors.ink }} accessibilityRole="header">
        {trip.who}’s {place}
      </Text>
      {groups.map((g) => (
        <View key={g.key} style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }} accessibilityRole="header">
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: g.dot }} />
            <Text variant="label" style={{ color: colors.ink }}>
              {g.label}
            </Text>
          </View>
          {g.rows.map((r, i) => (
            <Pressable
              key={r.key}
              disabled={!r.href}
              onPress={() => router.push(r.href as never)}
              accessibilityRole={r.href ? 'link' : 'text'}
              accessibilityLabel={[r.name, r.gem ? 'Hidden gem' : null, r.note, r.score != null ? `${trip.who} gave it ${formatScore(r.score)}` : null].filter(Boolean).join('. ')}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line, opacity: pressed ? 0.7 : 1 })}
            >
              <View style={{ width: 48, height: 48, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.sageSoft, alignItems: 'center', justifyContent: 'center' }}>{r.photo ? <PhotoFill photo={r.photo} /> : r.icon}</View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 15.5, lineHeight: 20, color: colors.ink }} numberOfLines={2}>
                  {r.name}
                  {r.gem ? <Text variant="tiny" style={{ color: colors.gold }}>{'  ✦ Hidden gem'}</Text> : null}
                </Text>
                {!!r.note && (
                  <Text variant="small" numberOfLines={2}>
                    {r.note}
                  </Text>
                )}
              </View>
              {r.score != null && <Text style={{ fontFamily: fonts.display, fontSize: 17, color: colors.stampInk }}>{formatScore(r.score)}</Text>}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

/** A small map of their places (the ones we can pin), tap to open the place's full map. Hidden when none can be pinned. */
function PicksMap({ trip, width }: { trip: FriendTrip; width: number }) {
  const all = placeMaps[trip.slug]?.pins ?? [];
  const names = new Set([trip.stay?.name, ...trip.eats.map((e) => e.name), ...trip.dos.map((d) => d.name)].filter(Boolean).map((n) => plain(n!)));
  const pins: MapPin[] = all.filter((p) => names.has(plain(p.name))).map((p, i) => ({ ...p, n: i + 1 }));
  if (!pins.length) return null;
  const height = Math.round(width * 0.62);
  return (
    <View style={{ paddingHorizontal: GUTTER, marginTop: 36, gap: 10 }}>
      <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line }}>
        <AreaMap slug={trip.slug} name={trip.place} width={width} height={height} pins={pins} picked={null} stay={null} onPin={() => {}} preview onPress={() => router.push(`/place/${trip.slug}`)} />
      </View>
      <Text variant="tiny">
        {pins.length} of {trip.who}’s places on the map · tap for the whole of {tripPlace(trip)}
      </Text>
    </View>
  );
}

/** Want to go and Save to a board (no trip planning: product rule 6). */
function ActOnIt({ trip, place, country, hasPage }: { trip: FriendTrip; place: string; country: string; hasPage: boolean }) {
  const wish = useWantToGo({ name: trip.place, country, slug: hasPage ? trip.slug : null });
  return (
    <View style={{ marginHorizontal: GUTTER, marginTop: 44, padding: 18, borderRadius: radius.lg, backgroundColor: colors.blushSoft, gap: 12 }}>
      <Text style={{ fontFamily: fonts.display, fontSize: 21, lineHeight: 27, color: colors.ink }}>Fancy {place}?</Text>
      <View style={{ gap: 10 }}>
        <WantToGoButton variant="block" saved={wish.saved} busy={wish.busy || !wish.ready} onPress={wish.toggle} />
        <Button title={`Save ${place} to a board`} kind="outline" onPress={() => router.push({ pathname: '/save', params: { place: trip.place, country, slug: hasPage ? trip.slug : '' } })} />
      </View>
    </View>
  );
}

/** Their photos full screen: swipe through, × to close. */
function PhotoViewer({ pics, index, onClose }: { pics: Pic[]; index: number | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const width = appWidth();
  const [at, setAt] = useState(0);
  const [was, setWas] = useState<number | null>(null);
  if (index !== was) {
    setWas(index);
    if (index != null) setAt(index);
  }
  return (
    <Modal visible={index != null} animationType="fade" onRequestClose={onClose} transparent>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: (index ?? 0) * width, y: 0 }}
          onMomentumScrollEnd={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {pics.map((p, i) => (
            <View key={i} style={{ width, flex: 1, justifyContent: 'center' }}>
              <Image source={p.uri ? { uri: p.uri } : p.photo ? photos[p.photo] : null} contentFit="contain" style={{ width, height: '80%' }} accessibilityLabel={`Photo ${i + 1} of ${pics.length}`} />
            </View>
          ))}
        </ScrollView>
        <View style={{ position: 'absolute', top: insets.top + 12, left: GUTTER, right: GUTTER, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="small" style={{ color: colors.onDark }}>
            {at + 1} / {pics.length}
          </Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close photos" hitSlop={12} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: colors.onDark, fontSize: 20, lineHeight: 22 }}>×</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
