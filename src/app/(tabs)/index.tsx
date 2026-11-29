import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { Row } from '@/components/cards';
import { FeedPost } from '@/components/FeedPost';
import { Avatar } from '@/components/Avatar';
import { useTripsWindow } from '@/components/profile';
import { CollectionTile } from '@/components/explore';
import { AddPersonIcon, SendIcon } from '@/components/Icons';
import { PhotoStamp } from '@/components/Photo';
import { ScoreStamp } from '@/components/ScoreStamp';
import { Text } from '@/components/Text';
import { ExampleTag, IconCircle, Screen, SectionHeader } from '@/components/ui';
import { Wordmark } from '@/components/Wordmark';
import { colors, fonts, GUTTER, appWidth, radius } from '@/constants/theme';
import { collectionTiles } from '@/lib/explore';
import { diversify, likeness, rankValue } from '@/lib/match';
import { featuresForSlug } from '@/lib/placeFeatures';
import { friendsFeed, places, rows, type FeedItem } from '@/lib/sample';
import { refreshUnread, useUnreadPostcards } from '@/lib/postcardsLive';
import { useTaste } from '@/lib/taste';
import { feedItemFor, fetchFriendsTrips, type RealFriendTrip } from '@/lib/friendsFeed';
import { fitLines, fitWordSize } from '@/lib/fit';
import { getStartTaste } from '@/lib/startTaste';
import { useAuth } from '@/lib/auth';
import { useTripPhoto } from '@/lib/useTripPhoto';
import { useWishBoard } from '@/lib/useWantToGo';

/**
 * Home: top picks for you, collections to dip into, then what your friends rated
 * (newest first). Everything else lives in Explore.
 */
export default function Home() {
  const width = appWidth();
  const t = useTaste();
  const unreadPostcards = useUnreadPostcards();
  const personal = t.profile.evidence > 0;
  // Friends' real trips, refreshed each time Home comes back into view.
  const [realFeed, setRealFeed] = useState<RealFriendTrip[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      fetchFriendsTrips()
        .then((r) => live && setRealFeed(r))
        .catch(() => {}); // keep what we had (or the sample feed)
      refreshUnread().catch(() => {}); // the paper plane's count
      return () => {
        live = false;
      };
    }, []),
  );

  // Top picks: your best matches that are new to you (not been, not saved). Before we
  // know your taste, the prototype's picks.
  const picks = personal
    ? diversify(
        places
          .filter((p) => p.score != null && !t.forSlug(p.slug)?.yours && !t.isSaved(p.slug))
          .map((p) => ({ slug: p.slug, name: p.name, sub: p.region, photo: p.photo, r: t.forSlug(p.slug)!, f: featuresForSlug(p.slug)! })),
        8,
        (x) => rankValue(x.r),
        // Not eight of the same: a little less for each pick very like one already chosen (owner, Nov 2026).
        (x, y) => likeness(x.f, y.f),
      )
        // Shown highest score first (owner, Nov 2026); the best matches above are the ones chosen.
        .sort((a, b) => b.r.score - a.r.score)
    : rows.picked
        .filter((p) => !!p.photo)
        .map((p) => ({ slug: p.slug, name: p.name, sub: p.sub, photo: p.photo, r: t.forSlug(p.slug) }))
        .sort((a, b) => (b.r?.score ?? 0) - (a.r?.score ?? 0));

  const collections = useMemo(() => collectionTiles(), []);

  // New here with nothing to go on? Ask what they love first (app/setup.tsx), once.
  const ready = t.ready;
  useEffect(() => {
    if (!ready || personal) return;
    let live = true;
    getStartTaste().then((s) => live && !s.done && router.push('/setup'));
    return () => {
      live = false;
    };
  }, [ready, personal]);


  const cardW = Math.round((width - GUTTER * 2) * 0.78);
  // The feed draws a dozen posts, then more as you scroll near the end (the same window as a profile's trips).
  const feedLength = realFeed && realFeed.length > 0 ? realFeed.length : friendsFeed.length;
  const more = useTripsWindow(feedLength);
  const cardH = Math.round(cardW * 1.22);

  return (
    <Screen tabBar onScroll={more.onScroll} scrollEventThrottle={64}>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 16, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        {/* On a 320-wide phone the tagline doesn't fit beside the two buttons, so it's left off there. */}
        <Wordmark tagline={width >= 360} />
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 2 }}>
          <IconCircle label="Find friends" onPress={() => router.push('/people')}>
            <AddPersonIcon color={colors.ink} />
          </IconCircle>
          <IconCircle label="Postcards" badge={unreadPostcards} onPress={() => router.push('/postcards')}>
            <SendIcon color={colors.ink} />
          </IconCircle>
        </View>
      </View>

      {/* Top picks for you */}
      <View style={{ marginTop: 26 }}>
        <SectionHeader action="Explore" onAction={() => router.navigate('/explore')}>
          {personal ? <AccentTitle before="Top picks for" accent="you" variant="heading" /> : <AccentTitle before="Popular" accent="picks" variant="heading" />}
        </SectionHeader>
        <Row gap={14}>
          {picks.map((p) => {
            const score = p.r?.score ?? null;
            // The name shrinks so its longest word fits beside the score stamp (no "Zanziba / r").
            // Room beside the stamp: card minus frame and padding (about 44) minus the stamp and gap (68).
            const nameSize = fitWordSize(p.name, cardW - 44 - 68, 30, 18);
            return (
              <Pressable
                key={p.slug}
                onPress={() => router.push(`/place/${p.slug}`)}
                accessibilityRole="link"
                accessibilityLabel={`${p.name}, ${p.sub}${score != null ? `, ${score.toFixed(1)} out of 10` : ''}`}
                style={{ width: cardW }}
              >
                <PhotoStamp photo={p.photo} width={cardW} height={cardH}>
                  <View style={{ position: 'absolute', left: 20, right: 20, bottom: 20, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text {...fitLines(p.name)} style={{ fontFamily: fonts.displayBold, fontSize: nameSize, lineHeight: Math.round(nameSize * 1.12), color: colors.onDark }}>{p.name}</Text>
                      {/* Two lines rather than "QUEENSLAND, AUS…". */}
                      <Text variant="label" style={{ color: colors.onDark, marginTop: 4 }} numberOfLines={2}>
                        {p.sub}
                      </Text>
                    </View>
                    {score != null && <ScoreStamp score={score} size="md" />}
                  </View>
                </PhotoStamp>
              </Pressable>
            );
          })}
        </Row>
      </View>

      {/* Collections */}
      <View style={{ marginTop: 30 }}>
        <SectionHeader action="See all" onAction={() => router.navigate('/explore')}>
          <AccentTitle before="Dip into" accent="collections" variant="heading" />
        </SectionHeader>
        <Row>
          {collections.map((c) => (
            <CollectionTile key={c.id} id={c.id} title={c.title} photo={c.photo} count={c.count} />
          ))}
        </Row>
      </View>

      {/* A line across, then "Your feed": what friends rated, newest first. */}
      <View style={{ height: 1, backgroundColor: colors.line, marginHorizontal: GUTTER, marginTop: 34 }} />
      <View style={{ marginTop: 28 }}>
        {/* No "Find friends" link here: it's the button at the top of Home (and in the banner when you follow nobody yet). */}
        <SectionHeader>
          <AccentTitle before="Your" accent="feed" variant="heading" />
        </SectionHeader>
        <AskBar />
        {realFeed && realFeed.length > 0 ? (
          <Feed items={realFeed.map(feedItemFor)} count={more.count} />
        ) : (
          // No friends yet: one slim line, then example posts, marked once at the top (owner, Nov 2026).
          <>
            <Pressable
              onPress={() => router.push('/people')}
              accessibilityRole="link"
              accessibilityLabel="Follow friends to see their trips. Find friends"
              style={({ pressed }) => ({ marginHorizontal: GUTTER, marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.cream, opacity: pressed ? 0.7 : 1 })}
            >
              <Text variant="small" numberOfLines={1} style={{ flex: 1, color: colors.ink }}>
                {width < 360 ? 'See friends’ trips here' : 'Follow friends to see their trips'}
              </Text>
              <Text variant="link" style={{ fontSize: 14 }}>
                Find friends ›
              </Text>
            </Pressable>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: GUTTER, marginTop: 22 }}>
              <ExampleTag />
              <Text variant="tiny">How your friends’ trips will look</Text>
            </View>
            <Feed items={friendsFeed} count={more.count} />
          </>
        )}
      </View>
    </Screen>
  );
}

/**
 * "Your feed": one post per trip (components/FeedPost.tsx), edge to edge with a hairline between them. A dozen are
 * drawn at first and more as you scroll, so a long feed stays smooth. One load of your Want to go board serves them all.
 */
function Feed({ items, count }: { items: FeedItem[]; count: number }) {
  const wish = useWishBoard();
  return (
    <View style={{ marginTop: 8 }}>
      {items.slice(0, count).map((f, i) => (
        <View key={f.id ?? `${f.who}-${f.place}`} style={i ? { borderTopWidth: 1, borderTopColor: colors.line } : undefined}>
          {/* "Tap to turn over" only on the first postcard: said once. */}
          <FeedPost item={f} hint={i === 0} wish={wish} />
        </View>
      ))}
    </View>
  );
}

/** "Ask your friends where to go": your picture and a soft pill, opening app/ask.tsx. */
function AskBar() {
  const width = appWidth();
  const { profile, session } = useAuth();
  const url = useTripPhoto(profile?.avatarPath);
  const name = profile?.name ?? session?.user.email?.split('@')[0] ?? 'You';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: GUTTER, marginTop: 4 }}>
      <Avatar name={name} uri={url} size={40} />
      <Pressable
        onPress={() => router.push('/ask')}
        accessibilityRole="button"
        accessibilityLabel="Ask your friends where to go"
        style={({ pressed }) => ({ flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, opacity: pressed ? 0.75 : 1 })}
      >
        <Text variant="body" numberOfLines={1} style={{ color: colors.muted, fontSize: 15 }}>
          {width < 360 ? 'Ask friends where to go' : 'Ask your friends where to go'}
        </Text>
      </Pressable>
    </View>
  );
}
