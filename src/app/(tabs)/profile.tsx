import * as ImagePicker from 'expo-image-picker';
import { Link, router, useFocusEffect } from 'expo-router';
import { Fragment, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { CountriesSheet } from '@/components/CountriesSheet';
import { Avatar } from '@/components/Avatar';
import { AddPersonIcon, PencilIcon, PlusIcon, SlidersIcon } from '@/components/Icons';
import { Text } from '@/components/Text';
import { BOARD_TILE, BoardCard, LovedHotelsBoard, ProfileBar, ProfileStats, ProfileTop, TasteLine, TripsSection, useTripsWindow } from '@/components/profile';
import { TravelMapCard } from '@/components/TravelMap';
import { TripCard } from '@/components/trip/TripCard';
import { Button, IconCircle, Screen, SectionHeader } from '@/components/ui';
import { Row, SavedTripCard } from '@/components/cards';
import { ListCover } from '@/components/lists';
import { useSavedTrips } from '@/lib/reactions';
import { fetchFollows, type Follows } from '@/lib/friends';
import { colors, GUTTER } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useTaste } from '@/lib/taste';
import { beenPlaces, wishPlaces } from '@/lib/travelPlaces';
import { boardMeta, fetchBoards, type Board } from '@/lib/boards';
import { boardCounts } from '@/lib/boardShape';
import { fetchMyTrips, setProfilePicture, visitedCountries, type Trip } from '@/lib/trips';
import { useTripPhoto } from '@/lib/useTripPhoto';

export default function You() {
  const { profile, session } = useAuth();
  const taste = useTaste();
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [boards, setBoards] = useState<Board[]>([]);
  const [follows, setFollows] = useState<Follows | null>(null);
  const savedTrips = useSavedTrips();

  const load = useCallback((isActive: () => boolean = () => true) => {
    // The map's "Want to go" places. If lists can't load, the map just shows where you've been.
    fetchBoards()
      .then((b) => isActive() && setBoards(b))
      .catch(() => {});
    fetchFollows()
      .then((f) => isActive() && setFollows(f))
      .catch(() => {});
    fetchMyTrips()
      .then((t) => {
        if (!isActive()) return;
        setTrips(t);
        setError(null);
      })
      .catch((e: Error) => isActive() && setError(e.message));
  }, []);

  // Load your trips each time You comes into view, so new and edited trips show up.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      load(() => active);
      return () => {
        active = false;
      };
    }, [load]),
  );

  const name = profile?.name ?? session?.user.email?.split('@')[0] ?? 'You';
  const list = useMemo(() => trips ?? [], [trips]);
  const been = useMemo(() => beenPlaces(list), [list]);
  const wish = useMemo(() => wishPlaces(boards.find((x) => x.kind === 'wish')?.items ?? []), [boards]);
  // One list for the tiles, the map's count and the countries sheet, so the numbers always match.
  const countries = useMemo(() => visitedCountries(list), [list]);
  const [showCountries, setShowCountries] = useState(false);

  const more = useTripsWindow(list.length);

  const myBoards = [...boards.filter((b) => b.kind === 'wish'), ...boards.filter((b) => b.kind !== 'wish')];
  const hasBoards = myBoards.length > 0 || savedTrips.length > 0 || taste.lovedHotels.length > 0;

  return (
    <Screen tabBar onScroll={more.onScroll} scrollEventThrottle={64}>
      {/* Find friends, Edit profile and Settings as three round buttons in the corner (owner, 5 Dec 2026: the text links were
          small and fiddly to tap). Find friends gets a dot while follow requests wait. */}
      <ProfileBar
        right={
          <>
            <IconCircle label="Find friends" dot={!!follows?.requests.length} dotLabel="follow requests waiting" onPress={() => router.push('/find-friends')}>
              <AddPersonIcon color={colors.olive} />
            </IconCircle>
            <IconCircle label="Edit profile" onPress={() => router.push('/edit-profile')}>
              <PencilIcon color={colors.olive} size={19} />
            </IconCircle>
            <IconCircle label="Settings" onPress={() => router.push('/settings')}>
              <SlidersIcon color={colors.olive} size={20} />
            </IconCircle>
          </>
        }
      />
      <ProfileTop
        picture={<ProfilePicture name={name} />}
        name={name}
        handle={profile?.handle ?? '…'}
        locked={!!profile && !profile.isPublic}
        counts={[
          { label: 'Followers', n: follows?.followers.length, onPress: () => router.push({ pathname: '/people', params: { tab: 'followers' } }) },
          { label: 'Following', n: follows?.following.length, onPress: () => router.push({ pathname: '/people', params: { tab: 'following' } }) },
        ]}
      />

      {/* Stats and the map are one section: the line of numbers, then where they are. */}
      <ProfileStats trips={list.length} countries={countries.length} known={!!trips} onCountries={() => setShowCountries(true)} />
      <CountriesSheet visible={showCountries} onClose={() => setShowCountries(false)} countries={countries} trips={list} />
      {trips && <TravelMapCard been={been} wish={wish} title="Your travel map" countries={countries.length} href="/map" />}

      <TasteLine label="Your taste" tastes={taste.tastes} />

      {/* Your boards: your boards, "Hotels I love" (makes itself once you've loved a hotel) and friends' trips you've saved. */}
      {hasBoards && (
        <View style={{ marginTop: 34 }}>
          <SectionHeader action="See all" onAction={() => router.navigate('/saved')}>
            <AccentTitle before="Your" accent="boards" variant="heading" />
          </SectionHeader>
          <Row gap={14}>
            {myBoards.map((b, i) => (
              <Fragment key={b.id}>
                <BoardCard
                  cover={<ListCover board={b} style={{ width: BOARD_TILE, borderRadius: 0 }} />}
                  title={b.name}
                  meta={boardCounts(b.items, b.layout)}
                  onPress={() => router.push(`/list/${b.id}`)}
                  accessibilityLabel={`${b.name}, ${boardMeta(b)}`}
                />
                {/* Straight after Want to go (or first, if there's no board yet). */}
                {i === 0 && <LovedHotelsBoard hotels={taste.lovedHotels} />}
              </Fragment>
            ))}
            {!myBoards.length && <LovedHotelsBoard hotels={taste.lovedHotels} />}
            {savedTrips.map((id) => (
              <SavedTripCard key={id} id={id} width={BOARD_TILE} square />
            ))}
          </Row>
        </View>
      )}

      {error ? (
        <View style={{ marginHorizontal: GUTTER, marginTop: 34, gap: 8, alignItems: 'flex-start' }}>
          <Text variant="body">{error}</Text>
          <Pressable accessibilityRole="button" onPress={() => load()} hitSlop={8}>
            <Text variant="link">Try again</Text>
          </Pressable>
        </View>
      ) : !trips ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 30 }} />
      ) : (
        <TripsSection
          title={['Your', 'trips']}
          trips={list}
          when={tripWhen}
          score={tripScore}
          count={more.count}
          render={(t, box) => <TripCard key={t.id} trip={t} box={box} />}
          empty={
            <View style={{ gap: 14, alignItems: 'flex-start' }}>
              <Text variant="body">No trips yet. Add the last place you went and how it was.</Text>
              <Link href="/add" asChild>
                <Button title="Add your first trip" size="sm" />
              </Link>
            </View>
          }
        />
      )}
    </Screen>
  );
}



/** Your picture (or initials). Tap it to choose a photo. */
function ProfilePicture({ name }: { name: string }) {
  const { profile, refreshProfile } = useAuth();
  const url = useTripPhoto(profile?.avatarPath);
  const [busy, setBusy] = useState(false);

  async function choose() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      exif: false, // never read location data from photos
      quality: 0.8,
    });
    const asset = !result.canceled ? result.assets[0] : null;
    if (!asset) return;
    setBusy(true);
    try {
      await setProfilePicture(asset.uri, asset.width, profile?.avatarPath);
      await refreshProfile();
    } catch (e) {
      Alert.alert('Couldn’t save your picture', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Pressable
      onPress={choose}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={profile?.avatarPath ? 'Change your profile picture' : 'Add a profile picture'}
    >
      <View style={{ opacity: busy ? 0.5 : 1 }}>
        <Avatar name={name} uri={url} size={76} />
      </View>
      <View
        style={{
          position: 'absolute',
          right: -2,
          bottom: -2,
          width: 26,
          height: 26,
          borderRadius: 13,
          backgroundColor: colors.ink,
          borderWidth: 2,
          borderColor: colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {busy ? <ActivityIndicator size="small" color={colors.stamp} /> : <PlusIcon color={colors.stamp} size={14} strokeWidth={2.6} />}
      </View>
    </Pressable>
  );
}



// Stable helpers for TripsSection (outside the component, so sorting isn't redone every render).
const tripWhen = (t: Trip) => `${t.month}|${t.createdAt}`;
const tripScore = (t: Trip) => t.score;
