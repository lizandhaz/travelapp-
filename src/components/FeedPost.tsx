import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { APP_NAME } from '@/constants/brand';
import { colors, fonts, GUTTER, radius, appWidth } from '@/constants/theme';
import { formatScore } from '@/lib/score';
import { getTrip, tripPic } from '@/lib/friendTrips';
import type { PhotoName } from '@/lib/photos';
import { getPlace, type FeedItem } from '@/lib/sample';
import { personHref } from '@/lib/samplePeople';
import { shareText } from '@/lib/share';
import { sampleCountry } from '@/lib/placeFeatures';
import type { Companions } from '@/lib/trips';
import { Avatar } from './Avatar';
import { FlipCard, hasPhotoFront, idOf } from './FeedPostcards';
import { PhotoFill } from './Photo';
import { SafetySheet } from './SafetySheet';
import { ScoreStamp } from './ScoreStamp';
import { Text } from './Text';
import { FeedActions } from './TripActions';

/**
 * One post in "Your feed" (owner, Nov 2026, borrowing the structure of a feed like Beli's, in COVA's own style):
 * edge to edge with a hairline between posts, no card box. Top to bottom: their face, their name and our score stamp;
 * a grey details line on one line ("6 nights · as a couple"; where they stayed is on the postcard's back); a strip you swipe sideways (the flip postcard, then their other
 * photos); "14 likes · 2 comments"; like, comment, share and save; when they posted it.
 * Owner, 1 Dec 2026 ("everything about a friend's trip should fit on the postcard"): nothing in a post opens the trip
 * page. Their face and name open their profile, the place's name on the postcard opens the place, and tapping the
 * postcard turns it over. No Want to go here. The score shows once (owner, 3 Dec 2026): on a photo postcard it's a bigger
 * stamp on the photo's top right corner (1.5×, flips away with the photo); on the map front it stays in the header (1.2×). A real person's post has a small ••• by when it was posted: Report or
 * block (the trip page it used to be on was retired, owner 1 Dec 2026).
 */

/** The feed's score stamps (owner, 3 Dec 2026): on the photo 1.5× the old header stamp (44), in the header 1.2×. */
const STAMP_PHOTO = 66;
const STAMP_HEADER = 53;

const WITH: Record<Companions, string> = { solo: 'on their own', partner: 'as a couple', friends: 'with friends', family: 'with family', work: 'for work' };
/** The same, shorter, for when the long one won't fit on one line (owner, 3 Dec 2026). */
const WITH_SHORT: Record<Companions, string> = { solo: 'solo', partner: 'couple', friends: 'friends', family: 'family', work: 'work' };

/**
 * The grey line under their name, always on one line (owner, 3 Dec 2026): "7 nights · with friends", or the shorter
 * "7 nights · friends" when that won't fit in `room` points; past that the line itself ends in "…". DM Sans at the
 * small size is about 7.3 points a letter.
 */
export function detailsLine(nights: number | null, companions: Companions | null, room: number): string {
  const n = nights ? `${nights} ${nights === 1 ? 'night' : 'nights'}` : null;
  const long = [n, companions ? WITH[companions] : null].filter(Boolean).join(' · ');
  if (long.length * 7.3 <= room) return long;
  return [n, companions ? WITH_SHORT[companions] : null].filter(Boolean).join(' · ');
}

/**
 * Who-with, nights and their other photos: from the post itself (real trips: the trip's photos after the cover) or the
 * sample friend's trip. Example posts that have a photo of their own add the place's other photos (the owner's), so
 * the strip shows; example posts without photos stay a single postcard, on purpose.
 */
function extrasOf(item: FeedItem) {
  if (item.id) return { nights: item.nights ?? null, companions: item.companions ?? null, more: item.morePhotos ?? [] };
  const t = getTrip(item.who, item.slug);
  const fromTrip = t ? t.photos.map((_, i) => tripPic(t, i)).filter((p): p is { photo?: PhotoName; uri?: string } => !!p) : [];
  const fromPlace: { photo?: PhotoName; uri?: string }[] = item.photo ? (getPlace(item.slug)?.photos ?? []).map((photo) => ({ photo })) : [];
  const seen = new Set<string>(item.photo ? [item.photo] : []);
  const more = [...fromTrip, ...fromPlace].filter((p) => {
    const k = p.photo ?? p.uri ?? '';
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return { nights: t?.nights ?? null, companions: t?.companions ?? null, more: more.slice(0, 5) };
}

/** `width` is the column the post sits in (the screen's width, or half of it in the iPad feed's two columns). */
export function FeedPost({ item, hint = false, width = appWidth() }: { item: FeedItem; hint?: boolean; width?: number }) {
  const [safety, setSafety] = useState(false);
  const { nights, companions, more } = extrasOf(item);
  const onPhoto = hasPhotoFront(item);
  const country = item.country ?? (item.slug ? sampleCountry(item.slug) : item.region.split(',').pop()?.trim() ?? '');
  // Nights and who with, on one line (owner, 3 Dec 2026): where they stayed is on the postcard's back, not here. The room
  // is the width beside the face (44 + 12), less the header's stamp when there is one (map fronts: 53 + 12).
  const room = width - GUTTER * 2 - 56 - (onPhoto ? 0 : STAMP_HEADER + 12);
  const details = detailsLine(nights, companions, room);
  const fullDetails = detailsLine(nights, companions, Infinity);
  const profile = item.ownerId ? `/user/${item.ownerId}` : personHref(item.who);
  const openProfile = profile ? () => router.push(profile as never) : undefined;
  const openPlace = item.slug ? () => router.push(`/place/${item.slug}`) : undefined;

  // The strip: the postcard fills the width on its own; with more photos it's a little narrower so the next one peeks in.
  const contentW = width - GUTTER * 2;
  const cardW = more.length ? Math.round(contentW * 0.86) : contentW;
  const cardH = Math.round(Math.min(380, cardW * (more.length ? 0.96 : 0.86)));
  const photoW = Math.round(cardH * 0.78);

  const share = () => shareText(`${item.who}'s trip`, `${item.who} went to ${item.place} and gave it ${formatScore(item.score)} on ${APP_NAME}.`);
  const who = `${item.who}, ${formatScore(item.score)} out of 10${fullDetails ? `, ${fullDetails}` : ''}${item.posted ? `, posted ${item.posted.toLowerCase()}` : ''}`;

  return (
    <View style={{ paddingTop: 20, paddingBottom: 18, gap: 14 }}>
      {/* Header: face and name (→ their profile), the details line and the score. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: GUTTER }}>
        <Pressable
          disabled={!openProfile}
          onPress={openProfile}
          accessibilityRole={openProfile ? 'link' : 'text'}
          accessibilityLabel={openProfile ? `${who}. Open their profile` : who}
          style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, opacity: pressed ? 0.7 : 1 })}
        >
          <Avatar face={item.face} uri={item.faceUri} name={item.who} size={44} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 17, lineHeight: 23, color: colors.ink }}>{item.who}</Text>
            {!!details && (
              <Text variant="small" numberOfLines={1} style={{ color: colors.muted }}>
                {details}
              </Text>
            )}
          </View>
        </Pressable>
        {!onPhoto && <ScoreStamp score={item.score} px={STAMP_HEADER} label={`${item.who} gave it ${formatScore(item.score)} out of 10`} />}
      </View>

      {/* The strip: the postcard first, then their other photos (just photos; they don't open anything). */}
      {more.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 10 }}>
          <FlipCard item={item} width={cardW} height={cardH} hint={hint} stamp={onPhoto} stampPx={STAMP_PHOTO} onPlace={openPlace} />
          {more.map((p, i) => (
            <View key={`${p.photo ?? p.uri}-${i}`} accessible accessibilityRole="image" accessibilityLabel={`${item.who}'s photo ${i + 2} from ${item.place}`} style={{ width: photoW, height: cardH, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.sand }}>
              <PhotoFill photo={p.photo ?? null} uri={p.uri ?? null} />
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={{ paddingHorizontal: GUTTER }}>
          <FlipCard item={item} width={cardW} height={cardH} hint={hint} stamp={onPhoto} stampPx={STAMP_PHOTO} onPlace={openPlace} />
        </View>
      )}

      <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
        <FeedActions id={idOf(item)} who={item.who} place={item.place} slug={item.slug} country={country} onShare={share} />
        {(!!item.posted || !!item.ownerId) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text variant="tiny" style={{ color: colors.muted }}>
              {item.posted ?? ''}
            </Text>
            {!!item.ownerId && (
              <Pressable onPress={() => setSafety(true)} accessibilityRole="button" accessibilityLabel={`Report this trip or block ${item.who}`} hitSlop={12} style={{ paddingHorizontal: 4 }}>
                <Text style={{ fontFamily: fonts.sansBold, fontSize: 16, letterSpacing: 1, color: colors.muted }}>•••</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
      {!!item.ownerId && safety && <SafetySheet target={{ userId: String(item.ownerId), tripId: idOf(item), name: item.who }} visible onClose={() => setSafety(false)} />}
    </View>
  );
}
