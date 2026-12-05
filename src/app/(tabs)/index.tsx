import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { Row } from '@/components/cards';
import { FeedPost } from '@/components/FeedPost';
import { PopularPeople } from '@/components/PopularPeople';
import { useTripsWindow } from '@/components/profile';
import { CollectionTile } from '@/components/explore';
import { AddPersonIcon, SendIcon } from '@/components/Icons';
import { PhotoStamp } from '@/components/Photo';
import { ScoreStamp } from '@/components/ScoreStamp';
import { Text } from '@/components/Text';
import { IconCircle, Screen, SectionHeader } from '@/components/ui';
import { Wordmark } from '@/components/Wordmark';
import { colors, fonts, GUTTER, appWidth } from '@/constants/theme';
import { postcardPlace } from '@/lib/postcardPlace';
import { formatScore } from '@/lib/score';
import { collectionTiles } from '@/lib/explore';
import { diversify, likeness, mainKind, rankValue } from '@/lib/match';
import { REC } from '@/lib/recWeights';
import { featuresForSlug } from '@/lib/placeFeatures';
import { friendsFeed, places, rows, type FeedItem } from '@/lib/sample';
import { refreshUnread, useUnreadNotifications } from '@/lib/notificationsLive';
import { useTaste } from '@/lib/taste';
import { feedItemFor, fetchFriendsTrips, type RealFriendTrip } from '@/lib/friendsFeed';
import { fitLines, fitWordSize } from '@/lib/fit';
import { invitePending } from '@/lib/boardInviteLink';
import { getStartTaste } from '@/lib/startTaste';
import { fetchFollows } from '@/lib/friends';

/**
 * Home: top picks for you, collections to dip into, then what your friends rated
 * (newest first). Everything else lives in Explore.
 */
export default function Home() {
  const width = appWidth();
  const t = useTaste();
  const unread = useUnreadNotifications();
  const personal = t.profile.evidence > 0;
  // Friends' real trips, refreshed each time Home comes back into view.
  const [realFeed, setRealFeed] = useState<RealFriendTrip[] | null>(null);
  // Whether you follow (or have asked to follow) anyone: "Popular on COVA" shows in the feed while you don't.
  const [followsNobody, setFollowsNobody] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      fetchFriendsTrips()
        .then((r) => live && setRealFeed(r))
        .catch(() => {}); // keep what we had (or the sample feed)
      fetchFollows()
        .then((f) => live && setFollowsNobody(f.following.length + f.sent.length === 0))
        .catch(() => {});
      refreshUnread().catch(() => {}); // the unread count on the Notifications button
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
        // Not eight of the same: a little less for each pick very like one already chosen (owner, Nov 2026), and at most
        // two from one country and three of one kind of holiday (owner, 4 Dec 2026; lib/recWeights.ts).
        (x, y) => likeness(x.f, y.f),
        0.3,
        [
          { key: (x) => x.sub.split(', ').pop() ?? null, max: REC.variety.perCountry },
          { key: (x) => mainKind(x.f), max: REC.variety.perKind },
        ],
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
    // Not while a board invite is opening: the board comes first, setup next time.
    getStartTaste().then(async (s) => {
      if (live && !s.done && !(await invitePending()) && live) router.push('/setup');
    });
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
          <IconCircle label="Find friends" onPress={() => router.push('/find-friends')}>
            <AddPersonIcon color={colors.ink} />
          </IconCircle>
          <IconCircle label="Notifications" badge={unread} onPress={() => router.push('/notifications')}>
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
            const label = postcardPlace({ place: p.name, region: p.sub }).label;
            return (
              <Pressable
                key={p.slug}
                onPress={() => router.push(`/place/${p.slug}`)}
                accessibilityRole="link"
                accessibilityLabel={`${p.name}, ${p.sub}${score != null ? `, ${formatScore(score)} out of 10` : ''}`}
                style={{ width: cardW }}
              >
                <PhotoStamp photo={p.photo} width={cardW} height={cardH}>
                  <View style={{ position: 'absolute', left: 20, right: 20, bottom: 20, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text {...fitLines(p.name)} style={{ fontFamily: fonts.displayBold, fontSize: nameSize, lineHeight: Math.round(nameSize * 1.12), color: colors.onDark }}>{p.name}</Text>
                      {/* The country as the small label, as on every postcard (lib/postcardPlace.ts): "GREECE", nothing under
                          "Tanzania" (it was "SERENGETI & KILIMANJARO, …", cut off and repeating the name; overnight audit 2). */}
                      {!!label && (
                        <Text variant="label" style={{ color: colors.onDark, marginTop: 4 }} numberOfLines={1}>
                          {label}
                        </Text>
                      )}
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
        <View style={{ paddingHorizontal: GUTTER, marginBottom: 4 }}>
          <AccentTitle before="Your" accent="feed" variant="heading" />
        </View>
        {/* While you follow nobody (owner, 1 Dec 2026): popular people with taste like yours, to follow. */}
        {followsNobody && <PopularPeople />}
        {/* Friends' trips once there are any; until then the example posts, without a label (owner, 30 Nov 2026). */}
        <Feed items={realFeed && realFeed.length > 0 ? realFeed.map(feedItemFor) : friendsFeed} count={more.count} />
      </View>
    </Screen>
  );
}

/**
 * "Your feed": one post per trip (components/FeedPost.tsx), edge to edge with a hairline between them. A dozen are
 * drawn at first and more as you scroll, so a long feed stays smooth. One load of your Want to go board serves them all.
 */
function Feed({ items, count }: { items: FeedItem[]; count: number }) {
  return (
    <View style={{ marginTop: 8 }}>
      {items.slice(0, count).map((f, i) => (
        <View key={f.id ?? `${f.who}-${f.place}`} style={i ? { borderTopWidth: 1, borderTopColor: colors.line } : undefined}>
          {/* "Tap to turn over" only on the first postcard: said once. */}
          <FeedPost item={f} hint={i === 0} />
        </View>
      ))}
    </View>
  );
}
