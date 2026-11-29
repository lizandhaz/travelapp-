import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';

import { APP_NAME } from '@/constants/brand';
import { colors, fonts, GUTTER, radius, appWidth } from '@/constants/theme';
import { getTrip, tripPic } from '@/lib/friendTrips';
import type { PhotoName } from '@/lib/photos';
import { getPlace, type FeedItem } from '@/lib/sample';
import { personHref } from '@/lib/samplePeople';
import { shareText } from '@/lib/share';
import { sampleCountry } from '@/lib/placeFeatures';
import type { Companions } from '@/lib/trips';
import { Avatar } from './Avatar';
import { FlipCard, idOf, openTrip } from './FeedPostcards';
import { PhotoFill } from './Photo';
import { ScoreStamp } from './ScoreStamp';
import { Text } from './Text';
import { FeedActions } from './TripActions';

/**
 * One post in "Your feed" (owner, Nov 2026, borrowing the structure of a feed like Beli's, in COVA's own style):
 * edge to edge with a hairline between posts, no card box. Top to bottom: their face, their name and our score stamp;
 * a grey details line ("6 nights · as a couple"); a strip you swipe sideways (the flip postcard, with the place's name and
 * country on its photo and their words on its back, then their other photos); "14 likes · 2 comments"; like, comment,
 * share, Want to go and save; when they posted it. The header opens the trip (owner, 30 Nov 2026: the place is said once,
 * on the postcard, and their words only on its back).
 */

const WITH: Record<Companions, string> = { solo: 'on their own', partner: 'as a couple', friends: 'with friends', family: 'with family', work: 'for work' };

export type WishBoard = { isOn: (p: { name: string; country: string; slug?: string | null }) => boolean; isBusy: (p: { name: string; country: string }) => boolean; toggle: (p: { name: string; country: string; slug?: string | null }) => void };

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

export function FeedPost({ item, hint = false, wish }: { item: FeedItem; hint?: boolean; wish: WishBoard }) {
  const { nights, companions, more } = extrasOf(item);
  const country = item.country ?? (item.slug ? sampleCountry(item.slug) : item.region.split(',').pop()?.trim() ?? '');
  const details = [nights ? `${nights} ${nights === 1 ? 'night' : 'nights'}` : null, companions ? WITH[companions] : null].filter(Boolean).join(' · ');
  const profile = personHref(item.who);
  // The place is on the postcard now; screen readers can still go straight to its page.
  const openPlace = () => (item.slug ? router.push(`/place/${item.slug}`) : openTrip(item));
  const place = { name: item.place, country, slug: item.slug || null };

  // The strip: the postcard fills the width on its own; with more photos it's a little narrower so the next one peeks in.
  const contentW = appWidth() - GUTTER * 2;
  const cardW = more.length ? Math.round(contentW * 0.86) : contentW;
  const cardH = Math.round(Math.min(380, cardW * (more.length ? 0.96 : 0.86)));
  const photoW = Math.round(cardH * 0.78);

  const share = () => shareText(`${item.who}'s trip`, `${item.who} went to ${item.place} and gave it ${item.score.toFixed(1)} on ${APP_NAME}.`);
  const a11y = `${item.who} went to ${item.place}, ${item.score.toFixed(1)} out of 10.${details ? ` ${details}.` : ''}${item.posted ? ` Posted ${item.posted.toLowerCase()}.` : ''} Open the trip`;

  return (
    <View style={{ paddingTop: 20, paddingBottom: 18, gap: 14 }}>
      {/* Header: face, name and stamp. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: GUTTER }}>
        <Pressable
          onPress={() => (profile ? router.push(profile as never) : openTrip(item))}
          accessibilityRole="link"
          accessibilityLabel={profile ? `${item.who}. Open their profile` : `${item.who}'s trip`}
          hitSlop={6}
        >
          <Avatar face={item.face} uri={item.faceUri} name={item.who} size={44} />
        </Pressable>
        <Pressable
          onPress={() => openTrip(item)}
          accessibilityRole="link"
          accessibilityLabel={a11y}
          accessibilityActions={item.slug ? [{ name: 'activate' }, { name: 'openPlace', label: `Open ${item.place}` }] : undefined}
          onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'openPlace' ? openPlace() : openTrip(item))}
          style={({ pressed }) => ({ flex: 1, gap: 2, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
        >
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 17, lineHeight: 23, color: colors.ink }}>{item.who}</Text>
          {!!details && (
            <Text variant="small" style={{ color: colors.muted }}>
              {details}
            </Text>
          )}
        </Pressable>
        <ScoreStamp score={item.score} size="sm" label={`${item.who} gave it ${item.score.toFixed(1)} out of 10`} />
      </View>

      {/* The strip: the postcard first, then their other photos. */}
      {more.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 10 }}>
          <FlipCard item={item} width={cardW} height={cardH} hint={hint} stamp={false} />
          {more.map((p, i) => (
            <Pressable
              key={`${p.photo ?? p.uri}-${i}`}
              onPress={() => openTrip(item)}
              accessibilityRole="imagebutton"
              accessibilityLabel={`${item.who}'s photo ${i + 2} from ${item.place}. Open the trip`}
              style={{ width: photoW, height: cardH, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.sand }}
            >
              <PhotoFill photo={p.photo ?? null} uri={p.uri ?? null} />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <View style={{ paddingHorizontal: GUTTER }}>
          <FlipCard item={item} width={cardW} height={cardH} hint={hint} stamp={false} />
        </View>
      )}

      <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
        <FeedActions
          id={idOf(item)}
          who={item.who}
          place={item.place}
          slug={item.slug}
          country={country}
          wish={{ saved: wish.isOn(place), busy: wish.isBusy(place), toggle: () => wish.toggle(place) }}
          onShare={share}
        />
        {!!item.posted && <Text variant="tiny" style={{ color: colors.muted }}>{item.posted}</Text>}
      </View>
    </View>
  );
}
