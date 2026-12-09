import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccentTitle } from '@/components/AccentTitle';
import { FeedPost } from '@/components/FeedPost';
import { EmptyFeed, FeaturedCollections, FRIENDS_GOAL, HomeSearchBar, InviteCard, QuickChips, YearBanner } from '@/components/HomeSections';
import { AddPersonIcon, BellIcon } from '@/components/Icons';
import { useTripsWindow } from '@/components/profile';
import { SuggestedPeople } from '@/components/SuggestedPeople';
import { IconCircle, Screen } from '@/components/ui';
import { Wordmark } from '@/components/Wordmark';
import { appWidth, colors, GUTTER, isWide } from '@/constants/theme';
import { getForAccount, setForAccount } from '@/lib/accountStore';
import { useAuth } from '@/lib/auth';
import { invitePending } from '@/lib/boardInviteLink';
import { fetchFollows, inviteFriends } from '@/lib/friends';
import { feedItemFor, fetchFriendsTrips, type RealFriendTrip } from '@/lib/friendsFeed';
import { refreshUnread, useUnreadNotifications } from '@/lib/notificationsLive';
import type { FeedItem } from '@/lib/sample';
import { getStartTaste } from '@/lib/startTaste';
import { useTaste } from '@/lib/taste';
import { fetchMyTrips, type Trip } from '@/lib/trips';
import { yearSummary, yearToShow } from '@/lib/yearInTravel';

/** Cards you've closed on Home, kept on the phone for each account. */
const INVITE_HIDDEN = 'home-invite-hidden';
const YEAR_HIDDEN = 'home-year-hidden';

/** How many posts before "Suggested for you" sits in the feed. */
const SUGGEST_AFTER = 2;

/**
 * Home (owner, 8 Dec 2026: "redesign it using Beli's structure", our own look; mainly your friends' feed with a quick
 * taste of Explore above it). Top to bottom: the wordmark with Find friends and Notifications (a bell with the unread
 * count); the search bar and quick chips, which stay pinned as you scroll; an invite card while you follow fewer than
 * five people; "Your 2026 in postcards" in December and January; Featured collections; then Your feed, with
 * "Suggested for you" after the first two posts (at the top, above a friendly empty message, for someone new).
 * On iPad the feed runs in two columns.
 */
export default function Home() {
  const width = appWidth(true);
  const wide = isWide();
  const insets = useSafeAreaInsets();
  const t = useTaste();
  const { profile } = useAuth();
  const unread = useUnreadNotifications();
  // Friends' real trips and who you follow, refreshed each time Home comes back into view.
  const [realFeed, setRealFeed] = useState<RealFriendTrip[] | null>(null);
  const [follows, setFollows] = useState<{ following: number; asked: number } | null>(null);
  const year = yearToShow(new Date());
  const [myTrips, setMyTrips] = useState<Trip[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      fetchFriendsTrips()
        .then((r) => live && setRealFeed(r))
        .catch(() => live && setRealFeed((had) => had ?? []));
      fetchFollows()
        .then((f) => live && setFollows({ following: f.following.length, asked: f.sent.length }))
        .catch(() => {});
      // Your own trips, only when the year banner might show (December and January).
      if (year) fetchMyTrips().then((r) => live && setMyTrips(r)).catch(() => {});
      refreshUnread().catch(() => {}); // the count on the bell
      return () => {
        live = false;
      };
    }, [year]),
  );

  // Cards you've closed: the invite card for good, the year banner for that year.
  const [hidden, setHidden] = useState<{ invite: boolean; year: string | null } | null>(null);
  useEffect(() => {
    Promise.all([getForAccount(INVITE_HIDDEN), getForAccount(YEAR_HIDDEN)])
      .then(([invite, y]) => setHidden({ invite: invite === '1', year: y }))
      .catch(() => setHidden({ invite: false, year: null }));
  }, []);
  const hideInvite = () => {
    setHidden((h) => ({ invite: true, year: h?.year ?? null }));
    setForAccount(INVITE_HIDDEN, '1').catch(() => {});
  };
  const hideYear = () => {
    setHidden((h) => ({ invite: h?.invite ?? false, year: String(year) }));
    setForAccount(YEAR_HIDDEN, String(year)).catch(() => {});
  };

  // New here with nothing to go on? Ask what they love first (app/setup.tsx), once.
  const ready = t.ready;
  const personal = t.profile.evidence > 0;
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

  const followsNobody = !!follows && follows.following + follows.asked === 0;
  const items = (realFeed ?? []).map(feedItemFor);
  const more = useTripsWindow(items.length);
  const invite = () => {
    inviteFriends(profile?.handle).catch(() => false);
  };
  const friends = follows ? follows.following + follows.asked : 0;
  const showInvite = !!follows && !!hidden && !hidden.invite && friends < FRIENDS_GOAL;
  const summary = year && myTrips ? yearSummary(myTrips, year) : null;
  const showYear = !!summary && summary.trips.length > 0 && !!hidden && hidden.year !== String(year);
  const suggested = <SuggestedPeople examples={followsNobody} onConnect={invite} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <Screen tabBar wide noTopInset stickyHeaderIndices={[1]} onScroll={more.onScroll} scrollEventThrottle={64}>
        {/* The wordmark scrolls away; the search bar and chips under it stay pinned. */}
        <View style={{ paddingHorizontal: GUTTER, paddingTop: 16, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          {/* On a 320-wide phone the tagline doesn't fit beside the two buttons, so it's left off there. */}
          <Wordmark tagline={width >= 360} />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 2 }}>
            <IconCircle label="Find friends" onPress={() => router.push('/find-friends')}>
              <AddPersonIcon color={colors.ink} />
            </IconCircle>
            <IconCircle label="Notifications" badge={unread} onPress={() => router.push('/notifications')}>
              <BellIcon color={colors.ink} />
            </IconCircle>
          </View>
        </View>

        <View style={{ backgroundColor: colors.bg, paddingTop: 14, paddingBottom: 14 }}>
          <HomeSearchBar />
          {/* An explicit space (not `gap`): on iPhone the pinned header lost it and the chips touched the search bar. */}
          <View style={{ marginTop: 12 }}>
            <QuickChips width={width} />
          </View>
        </View>

        <View style={{ paddingTop: 10, gap: 26 }}>
          {showInvite && <InviteCard following={friends} onInvite={invite} onDismiss={hideInvite} />}
          {showYear && summary && <YearBanner summary={summary} onDismiss={hideYear} />}
          <FeaturedCollections width={width} />

          <View style={{ borderTopWidth: 1, borderTopColor: colors.line, marginHorizontal: GUTTER }} />
          <View>
            <View style={{ paddingHorizontal: GUTTER, marginBottom: 4 }}>
              <AccentTitle before="Your" accent="feed" variant="heading" />
            </View>
            {realFeed === null ? null : !items.length ? (
              // Nothing yet: people to follow first, then a friendly line.
              <>
                {suggested}
                <EmptyFeed followsAnyone={!followsNobody} />
              </>
            ) : (
              <Feed items={items} count={more.count} width={width} columns={wide ? 2 : 1} insert={suggested} />
            )}
          </View>
        </View>
      </Screen>
    </View>
  );
}

/**
 * Your feed: one post per trip (components/FeedPost.tsx), edge to edge with a hairline between them (in two columns
 * on iPad), with `insert` ("Suggested for you") across the page after the first two. A dozen posts are drawn at
 * first and more as you scroll, so a long feed stays smooth.
 */
function Feed({ items, count, width, columns, insert }: { items: FeedItem[]; count: number; width: number; columns: 1 | 2; insert: React.ReactNode }) {
  const shown = items.slice(0, count);
  const colW = width / columns;
  const block = (list: FeedItem[], first: boolean) => {
    // On iPad, two columns side by side, newest first along each row (left, right, left…).
    const cols = Array.from({ length: columns }, (_, c) => list.filter((_, i) => i % columns === c));
    return (
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        {cols.map((col, c) => (
          <View key={c} style={{ width: colW }}>
            {col.map((f, i) => (
              <View key={f.id ?? `${f.who}-${f.place}`}>
                {i > 0 && <View style={{ height: 1, backgroundColor: colors.line, marginHorizontal: columns > 1 ? GUTTER : 0 }} />}
                {/* "Tap to turn over" only on the first postcard: said once. */}
                <FeedPost item={f} hint={first && c === 0 && i === 0} width={colW} />
              </View>
            ))}
          </View>
        ))}
      </View>
    );
  };
  return (
    <View style={{ marginTop: 4 }}>
      {block(shown.slice(0, SUGGEST_AFTER), true)}
      <View style={{ borderTopWidth: 1, borderBottomWidth: shown.length > SUGGEST_AFTER ? 1 : 0, borderColor: colors.line }}>{insert}</View>
      {shown.length > SUGGEST_AFTER && block(shown.slice(SUGGEST_AFTER), false)}
    </View>
  );
}
