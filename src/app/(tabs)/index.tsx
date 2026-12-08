import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { FeedPost } from '@/components/FeedPost';
import { PopularPeople } from '@/components/PopularPeople';
import { useTripsWindow } from '@/components/profile';
import { AddPersonIcon, SendIcon } from '@/components/Icons';
import { Text } from '@/components/Text';
import { TopPickCard, TopPicksSection } from '@/components/TopPicks';
import { IconCircle, Screen } from '@/components/ui';
import { Wordmark } from '@/components/Wordmark';
import { APP_NAME } from '@/constants/brand';
import { appWidth, colors, GUTTER, isWide } from '@/constants/theme';
import { friendsFeed, type FeedItem } from '@/lib/sample';
import { refreshUnread, useUnreadNotifications } from '@/lib/notificationsLive';
import { useTaste } from '@/lib/taste';
import { homePick, useTopPicks } from '@/lib/topPicks';
import { feedItemFor, fetchFriendsTrips, type RealFriendTrip } from '@/lib/friendsFeed';
import { invitePending } from '@/lib/boardInviteLink';
import { getStartTaste } from '@/lib/startTaste';
import { fetchFollows } from '@/lib/friends';

/**
 * Home is your feed (owner, 8 Dec 2026: "give each tab one clear job"; top picks and collections moved to Explore).
 * The wordmark with Find friends and Notifications, then "Your feed": one slim top pick (More in Explore), then what
 * your friends rated, newest first. While you follow nobody: a short welcome, people to follow and your top picks
 * instead, until you follow someone. On iPad the feed runs in two columns.
 */
export default function Home() {
  const width = appWidth(true);
  const wide = isWide();
  const t = useTaste();
  const unread = useUnreadNotifications();
  const { personal, picks } = useTopPicks();
  const pick = homePick(picks);
  // Friends' real trips, refreshed each time Home comes back into view.
  const [realFeed, setRealFeed] = useState<RealFriendTrip[] | null>(null);
  // Whether you follow (or have asked to follow) anyone. Until we know, the feed shows as usual.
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

  // The feed draws a dozen posts, then more as you scroll near the end (the same window as a profile's trips).
  const items = realFeed && realFeed.length > 0 ? realFeed.map(feedItemFor) : friendsFeed;
  const more = useTripsWindow(items.length);

  return (
    <Screen tabBar wide onScroll={more.onScroll} scrollEventThrottle={64}>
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

      <View style={{ paddingHorizontal: GUTTER, marginTop: 26, marginBottom: 14 }}>
        <AccentTitle before="Your" accent="feed" />
      </View>

      {followsNobody ? (
        // New here (owner, 8 Dec 2026): a short welcome, people to follow and your top picks, until you follow someone.
        <View>
          <View style={{ paddingHorizontal: GUTTER, gap: 4 }}>
            <Text variant="subheading">Welcome to {APP_NAME}</Text>
            <Text variant="bodySoft">Follow friends and their trips will show here. Here are a few people to start with.</Text>
          </View>
          <PopularPeople />
          <View style={{ marginTop: 22 }}>
            <TopPicksSection picks={picks} personal={personal} width={width} action={width >= 360 ? { label: 'More in Explore', onPress: () => router.navigate('/explore') } : undefined} />
          </View>
        </View>
      ) : (
        <View>
          {pick && <TopPickCard pick={pick} personal={personal} />}
          {/* Friends' trips once there are any; until then the example posts, without a label (owner, 30 Nov 2026). */}
          <Feed items={items} count={more.count} width={width} columns={wide ? 2 : 1} />
        </View>
      )}
    </Screen>
  );
}

/**
 * "Your feed": one post per trip (components/FeedPost.tsx), edge to edge with a hairline between them (in two columns
 * on iPad). A dozen are drawn at first and more as you scroll, so a long feed stays smooth.
 */
function Feed({ items, count, width, columns }: { items: FeedItem[]; count: number; width: number; columns: 1 | 2 }) {
  const shown = items.slice(0, count);
  // On iPad, two columns side by side, newest first along each row (left, right, left…).
  const cols = Array.from({ length: columns }, (_, c) => shown.filter((_, i) => i % columns === c));
  const colW = width / columns;
  return (
    <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'flex-start' }}>
      {cols.map((col, c) => (
        <View key={c} style={{ width: colW }}>
          {col.map((f, i) => (
            <View key={f.id ?? `${f.who}-${f.place}`}>
              {i > 0 && <View style={{ height: 1, backgroundColor: colors.line, marginHorizontal: columns > 1 ? GUTTER : 0 }} />}
              {/* "Tap to turn over" only on the first postcard: said once. */}
              <FeedPost item={f} hint={c === 0 && i === 0} width={colW} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
