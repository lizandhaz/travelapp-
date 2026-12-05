import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { Avatar } from '@/components/Avatar';
import { Row } from '@/components/cards';
import { ListCover } from '@/components/lists';
import { BarIcon, BOARD_TILE, BoardCard, FollowRow, FriendTripTile, ProfileBar, ProfileStats, ProfileTop, TripsSection, useTripsWindow } from '@/components/profile';
import { SafetySheet } from '@/components/SafetySheet';
import { Text } from '@/components/Text';
import { TravelMapCard, TravelMapLocked } from '@/components/TravelMap';
import { BackButton, LoadFailed, Screen, SectionHeader } from '@/components/ui';
import { colors, GUTTER } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { boardMeta, fetchBoardsOf, type Board } from '@/lib/boards';
import { boardCounts } from '@/lib/boardShape';
import { follow, unfollow } from '@/lib/friends';
import { fetchTripsOfPerson, type RealFriendTrip } from '@/lib/friendsFeed';
import { isoMonth } from '@/lib/samplePeople';
import { countryOf } from '@/lib/knownPlaces';
import { placeHref } from '@/lib/travelMapData';
import { firstName } from '@/lib/names';
import { fetchProfileCard, type ProfileCard } from '@/lib/profiles';
import { countriesOf, uniquePlaces, wishPlaces, type MapPlace } from '@/lib/travelPlaces';
import { useTripPhoto } from '@/lib/useTripPhoto';

/**
 * A real person's profile (owner, Nov 2026: public or private, their choice). Laid out like You. What shows depends
 * on what they share with you: followers see what they share; on a public profile, anyone sees the parts set to
 * "Everyone". The database decides (profile_card, and the rules on trips and boards); this page just shows it.
 */
export default function UserProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.user.id ?? '';
  const [card, setCard] = useState<ProfileCard | null | undefined>(undefined);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [trips, setTrips] = useState<RealFriendTrip[]>([]);
  const [boards, setBoards] = useState<Board[]>([]);
  const [busy, setBusy] = useState(false);
  const [safety, setSafety] = useState(false);
  const face = useTripPhoto(card?.avatarPath ?? null);
  const more = useTripsWindow(trips.length);

  const apply = (r: Loaded) => {
    setCard(r.card);
    setTrips(r.trips);
    setBoards(r.boards);
  };
  const load = () => loadProfile(id).then(apply).catch(() => {});
  useEffect(() => {
    let live = true;
    loadProfile(id)
      .then((r) => live && apply(r))
      .catch((e: Error) => live && setFailed(e.message));
    return () => {
      live = false;
    };
  }, [id, attempt]);

  if (failed)
    return (
      <LoadFailed
        message={failed}
        onRetry={() => {
          setFailed(null);
          setCard(undefined);
          setAttempt((n) => n + 1);
        }}
      />
    );

  if (card === undefined)
    return (
      <Screen>
        <ActivityIndicator color={colors.accent} style={{ marginTop: 120 }} />
      </Screen>
    );
  if (card === null)
    return (
      <Screen>
        <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 20 }}>
          <BackButton />
          <Text variant="body">This profile isn’t available.</Text>
        </View>
      </Screen>
    );

  const first = firstName(card.name);
  const isMe = card.status === 'me';
  // Their travel map, only what they share with you (lib/travelPlaces.ts loadUserMap has the same rules): Been from the
  // trips you can see, Want to go only if their Want to go board is visible to you.
  const been: MapPlace[] = uniquePlaces(trips.map((t) => ({ name: t.place, country: countryOf({ name: t.place, country: t.country }), href: placeHref(t.place) })));
  const wish = card.seeStats ? uniquePlaces(wishPlaces(boards.find((b) => b.kind === 'wish')?.items ?? [])) : [];
  const nothingShared = !card.seeTrips && !card.seeBoards && !card.seeStats;

  async function toggleFollow() {
    if (!card) return;
    setBusy(true);
    try {
      if (card.status === 'none') await follow(card.id);
      else await unfollow(card.id, me);
      await load();
    } catch {
      // Leave as it was.
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen onScroll={more.onScroll} scrollEventThrottle={64}>
      <ProfileBar
        left={<BackButton />}
        right={
          !isMe && (
            <BarIcon label={`Report or block ${card.name}`} onPress={() => setSafety(true)}>
              <Text style={{ fontSize: 20, color: colors.muted, letterSpacing: 1 }}>•••</Text>
            </BarIcon>
          )
        }
      />

      <ProfileTop
        picture={<Avatar name={card.name} uri={face} size={76} />}
        name={card.name}
        handle={card.handle}
        locked={!card.isPublic}
        counts={[
          { label: 'Followers', n: card.followers, onPress: () => {} },
          { label: 'Following', n: card.following, onPress: () => {} },
        ]}
      />

      {!isMe && (
        <FollowRow
          title={card.status === 'following' ? 'Following' : card.status === 'requested' ? 'Requested' : card.followsYou ? 'Follow back' : 'Follow'}
          on={card.status !== 'none'}
          followsYou={card.followsYou}
          disabled={busy}
          onPress={toggleFollow}
          accessibilityLabel={card.status === 'none' ? `Follow ${card.name}` : `${card.status === 'following' ? 'Following' : 'Requested'} ${card.name}. Tap to undo`}
        />
      )}

      {card.seeStats && card.trips != null && <ProfileStats trips={card.trips} countries={card.countries ?? 0} />}
      {card.seeStats ? (
        <TravelMapCard been={been} wish={wish} title={isMe ? 'Your travel map' : `${first}’s travel map`} countries={countriesOf(been)} href={`/map?user=${card.id}`} />
      ) : (
        !isMe && !nothingShared && <TravelMapLocked first={first} canFollow={card.status === 'none'} />
      )}

      {nothingShared && (
        <View style={{ marginHorizontal: GUTTER, marginTop: 24, paddingTop: 18, borderTopWidth: 1, borderColor: colors.line, gap: 4 }}>
          <Text variant="subheading">This profile is private</Text>
          <Text variant="small">Follow {first} to see their trips once they accept.</Text>
        </View>
      )}

      {!card.seeTrips && (card.seeBoards || card.seeStats) && (
        <Text variant="small" style={{ paddingHorizontal: GUTTER, marginTop: 18 }}>
          {first} shares trips with followers only.{card.status === 'none' ? ` Follow to see them.` : ''}
        </Text>
      )}

      {card.seeBoards && boards.length > 0 && (
        <View style={{ marginTop: 34 }}>
          <SectionHeader>
            <AccentTitle before={`${first}’s`} accent="boards" variant="heading" />
          </SectionHeader>
          <Row gap={14}>
            {boards.map((b) => (
              <BoardCard key={b.id} cover={<ListCover board={b} style={{ width: BOARD_TILE, borderRadius: 0 }} />} title={b.name} meta={boardCounts(b.items, b.layout)} accessibilityLabel={`${b.name}, ${boardMeta(b)}`} />
            ))}
          </Row>
        </View>
      )}

      {card.seeTrips && (
        <TripsSection
          title={[`${first}’s`, 'trips']}
          trips={trips}
          when={(t) => isoMonth(t.month)}
          score={(t) => t.score}
          count={more.count}
          render={(t, box) => <FriendTripTile key={t.id} trip={t} box={box} />}
          empty={<Text variant="bodySoft">{first} hasn’t shared a trip yet.</Text>}
        />
      )}

      {!isMe && <SafetySheet target={{ userId: card.id, name: card.name }} visible={safety} onClose={() => setSafety(false)} onBlocked={() => router.back()} />}
    </Screen>
  );
}

type Loaded = { card: ProfileCard | null; trips: RealFriendTrip[]; boards: Board[] };

/** Their card, then only the parts they share with you. */
async function loadProfile(id: string): Promise<Loaded> {
  const card = await fetchProfileCard(id);
  if (!card) return { card: null, trips: [], boards: [] };
  const person = { userId: card.id, name: card.name, handle: card.handle, avatarPath: card.avatarPath };
  const [trips, boards] = await Promise.all([card.seeTrips ? fetchTripsOfPerson(person) : Promise.resolve([]), card.seeBoards ? fetchBoardsOf(card.id) : Promise.resolve([])]);
  return { card, trips, boards };
}
