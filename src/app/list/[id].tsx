import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, View, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BoardInviteSheet, Face, FaceStack, MembersSheet, NoteSheet } from '@/components/BoardSharing';
import { AddPersonIcon, HeartIcon, LockIcon, PencilIcon, PlusIcon, SearchIcon, ShareIcon } from '@/components/Icons';
import { photoForItem, placeSlugForItem, WishStar } from '@/components/lists';
import { PhotoFill, Shade } from '@/components/Photo';
import { ScoreStamp } from '@/components/ScoreStamp';
import { Text } from '@/components/Text';
import { PlacePicker } from '@/components/trip/PlacePicker';
import { BackButton, Button, Card, ErrorNotice, IconCircle, Input, Notice, Screen } from '@/components/ui';
import { colors, fonts, GUTTER, radius, appWidth } from '@/constants/theme';
import { addToBoard, deleteBoard, fetchBoard, fetchSharedWishes, findOnBoard, removeFromBoard, shareBoard, updateBoard, type Board, type BoardItem } from '@/lib/boards';
import { boardCounts, boardDestination, destinationGroups, isSamePlace, SPOT_SECTIONS, type DestinationGroup } from '@/lib/boardShape';
import { spotOptions, type SpotOption } from '@/lib/boardSpots';
import { photos, type PhotoName } from '@/lib/photos';
import { InviteSheet } from '@/components/InviteSheet';
import { countryOf } from '@/lib/knownPlaces';
import { useAuth } from '@/lib/auth';
import { addedByLine, byLoved, canEdit, firstName, isShared, sharedLabel, type BoardPerson, type BoardRole, type Hearts } from '@/lib/boardPeople';
import { fetchBoardPeople, fetchHearts, leaveBoard, setHeart } from '@/lib/boardSharing';
import { useTaste } from '@/lib/taste';
import { fetchPlaces, placeLabel, type Place } from '@/lib/trips';

const PIN: Record<string, string> = { stay: colors.olive, eat: colors.accent, do: colors.ink };
const KIND_LABEL: Record<string, string> = { place: 'Place', stay: 'Stay', eat: 'Eat', do: 'Do', gem: 'Hidden gem' };

/**
 * Shared boards (owner, 4 Dec 2026): who's on it, what you may do, hearts and notes, handed down to every row.
 * `shared` is false for a board only its owner is on: then rows look as they always did.
 */
type ShareCtx = {
  shared: boolean;
  canEdit: boolean;
  people: BoardPerson[];
  myId: string;
  hearts: Hearts;
  loved: boolean;
  onHeart: (item: BoardItem) => void;
  onNote: (item: BoardItem) => void;
};
const Share = createContext<ShareCtx>({ shared: false, canEdit: true, people: [], myId: '', hearts: {}, loved: false, onHeart: () => {}, onNote: () => {} });

/**
 * One of your boards (owner, Nov 2026: "two types of board"):
 *  - a destination board is about one place ("Crete 2027"): the place is the theme (its photo on the cover, "Crete,
 *    Greece" as the label), and the board holds its hotels, restaurants and things to do under small headings;
 *    "+ Add to Crete" searches that place's spots;
 *  - a collection holds several places, each as its own section (a photo banner, your score) with its saved spots
 *    underneath; "+ Add a place" adds a new section.
 * Adding the destination again to a destination board just says so; adding a different place offers to make it a
 * collection.
 */
export default function ListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [board, setBoard] = useState<Board | null | undefined>(undefined);
  const [error, setError] = useState<{ message: string } | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [adding, setAdding] = useState<Place | null>(null);
  const [pickerKey, setPickerKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  // The add sheet: places (collections, or "a different place" on a destination board) or the destination's spots.
  const [sheet, setSheet] = useState<null | 'place' | 'spot'>(null);
  const [spotQuery, setSpotQuery] = useState('');
  // A different place picked on a destination board: asks before making it a collection.
  const [convert, setConvert] = useState<Place | null>(null);
  const [wishShares, setWishShares] = useState<Record<string, { id: string; name: string }[]>>({});
  const [inviting, setInviting] = useState<BoardItem | null>(null);
  // Shared boards: who's on it, hearts, the sheets, and the order (newest, or most loved).
  const { session } = useAuth();
  const myId = session?.user.id ?? '';
  const [people, setPeople] = useState<BoardPerson[]>([]);
  const [hearts, setHearts] = useState<Hearts>({});
  const [membersOpen, setMembersOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [noteFor, setNoteFor] = useState<BoardItem | null>(null);
  const [loved, setLoved] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  /** `quiet`: a background refresh (every 15 s on a shared board) that doesn't show errors. */
  const load = useCallback(
    (quiet = false) =>
      fetchBoard(id)
        .then(async (b) => {
          if (b?.kind === 'list' && myId) {
            const [p, h] = await Promise.all([fetchBoardPeople(b.id), fetchHearts(b.id, myId)]);
            setPeople(p);
            setHearts(h);
          }
          setBoard(b);
          setError(null);
          if (b?.kind === 'wish') fetchSharedWishes().then(setWishShares);
        })
        .catch((e: Error) => !quiet && setError({ message: e.message })),
    [id, myId],
  );

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  // Changes by others show up without refreshing: every 15 seconds while a shared board is open (and pull to refresh).
  const sharedNow = isShared(people);
  useFocusEffect(
    useCallback(() => {
      if (!sharedNow) return;
      const t = setInterval(() => load(true), 15000);
      return () => clearInterval(t);
    }, [sharedNow, load]),
  );
  useEffect(() => {
    fetchPlaces().then(setPlaces);
  }, []);

  function closeSheet() {
    setSheet(null);
    setAdding(null);
    setConvert(null);
    setNote(null);
    setSpotQuery('');
    setPickerKey((k) => k + 1);
  }

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    try {
      await work();
      await load();
    } catch (e) {
      setError({ message: e instanceof Error ? e.message : 'Something went wrong.' });
    } finally {
      setBusy(false);
    }
  }

  /** Adds a place: a new section on a collection; on a destination board, the same place says so and another offers a collection. */
  async function addPlace() {
    if (!board || !adding?.name.trim()) return;
    const place = { ...adding, country: countryOf(adding) };
    const slug = placeSlugForItem({ slug: null, name: place.name });
    if (board.layout === 'destination') {
      const dest = boardDestination(board.items);
      if (!dest || isSamePlace({ name: place.name, slug }, dest.place)) {
        if (dest) return setNote(`${dest.place.name} is already this board’s place. Add its hotels, restaurants and things to do instead.`);
        // No place yet: this becomes the board's destination.
        await run(() => addToBoard(board.id, { ...place, slug }));
        return closeSheet();
      }
      // Only the owner can change what kind of board it is.
      if (board.ownerId !== myId) return setNote(`${dest.place.name} is this board’s place. Only ${ownerName} can make it a board of several places.`);
      return setConvert(place);
    }
    const there = findOnBoard(board, place) ?? destinationGroups(board.items).find((g) => g.item && isSamePlace(g.place, { name: place.name, slug }))?.item;
    if (there) {
      const by = isShared(people) ? addedByLine(there.addedBy, people, myId) : null;
      return setNote(`${placeLabel(place)} is already on this board${by ? ` (${by.charAt(0).toLowerCase()}${by.slice(1)})` : ''}.`);
    }
    let result: unknown;
    await run(async () => {
      result = await addToBoard(board.id, { ...place, slug });
    });
    if (result === 'already') return setNote(`${placeLabel(place)} is already on this board.`);
    closeSheet();
  }

  /** "Make it a collection": keeps the destination as the first section and adds the new place. */
  async function makeCollection() {
    if (!board || !convert) return;
    const dest = boardDestination(board.items);
    await run(async () => {
      await updateBoard(board.id, { layout: 'collection' });
      if (dest && !dest.item) await addToBoard(board.id, { name: dest.place.name, country: dest.place.country, slug: dest.place.slug });
      await addToBoard(board.id, { ...convert, slug: placeSlugForItem({ slug: null, name: convert.name }) });
    });
    closeSheet();
  }

  /** Saves one of the destination's hotels, restaurants or things to do. */
  async function addSpot(o: SpotOption) {
    if (!board) return;
    const dest = boardDestination(board.items);
    if (!dest) return;
    await run(() => addToBoard(board.id, { name: o.name, country: dest.place.country, slug: null, kind: o.kind, parentName: dest.place.name, parentSlug: dest.place.slug ?? placeSlugForItem({ slug: null, name: dest.place.name }) }));
  }

  async function remove(itemId: string) {
    if (!board) return;
    setBoard({ ...board, items: board.items.filter((i) => i.id !== itemId) }); // feels instant
    try {
      await removeFromBoard(itemId);
    } catch (e) {
      setError({ message: e instanceof Error ? e.message : 'Something went wrong.' });
      load();
    }
  }

  async function share() {
    if (!board) return;
    const ok = await shareBoard(board);
    setNote(ok ? null : 'Sharing isn’t available on this device.');
  }

  async function heart(item: BoardItem) {
    const was = hearts[item.id] ?? { count: 0, mine: false };
    setHearts({ ...hearts, [item.id]: { count: was.count + (was.mine ? -1 : 1), mine: !was.mine } }); // feels instant
    try {
      await setHeart(item.id, !was.mine, myId);
    } catch (e) {
      setError({ message: e instanceof Error ? e.message : 'Something went wrong.' });
      load(true);
    }
  }

  async function leave() {
    if (!board) return;
    setBusy(true);
    try {
      await leaveBoard(board.id);
      goToSaved();
    } catch (e) {
      setError({ message: e instanceof Error ? e.message : 'Something went wrong.' });
      setBusy(false);
    }
  }

  async function removeList() {
    if (!board) return;
    setBusy(true);
    try {
      await deleteBoard(board.id);
      goToSaved();
    } catch (e) {
      setError({ message: e instanceof Error ? e.message : 'Something went wrong.' });
      setBusy(false);
    }
  }

  const owner = people.find((p) => p.role === 'owner');
  const ownerName = owner ? firstName(owner.name) : 'the owner';

  if (!board) {
    return (
      <Screen>
        <View style={{ padding: GUTTER, paddingTop: 14, gap: 16 }}>
          <BackButton />
          {error ? (
            <>
              <Text variant="body" accessibilityRole="alert">
                {error.message}
              </Text>
              <Button title="Try again" kind="outline" onPress={() => load()} style={{ alignSelf: 'flex-start' }} />
            </>
          ) : board === null ? (
            <Text variant="body">That board couldn’t be found. It may have been deleted.</Text>
          ) : (
            <ActivityIndicator color={colors.accent} />
          )}
        </View>
      </Screen>
    );
  }

  const isWish = board.kind === 'wish';
  const isDest = board.layout === 'destination';
  const dest = isDest ? boardDestination(board.items) : null;
  const destSlug = dest ? (dest.place.slug ?? placeSlugForItem({ slug: null, name: dest.place.name })) : null;
  const groups = destinationGroups(board.items);
  const savedNames = new Set(board.items.filter((i) => i.kind !== 'place').map((i) => i.name.trim().toLowerCase()));
  // On a one-place board, anything from another place (saved before, or from an older app) sits under "Elsewhere".
  const elsewhere = dest ? board.items.filter((i) => (i.kind !== 'place' && !dest.spots.includes(i)) || (i.kind === 'place' && i !== dest.item && !isSamePlace(i, dest.place))) : [];
  const screenW = appWidth();
  const ownerLabel = board.ownerId !== myId && owner ? `${firstName(owner.name)}’s board` : 'Your board';
  const label = isDest && dest ? [dest.place.name, dest.place.country !== dest.place.name ? dest.place.country : null].filter(Boolean).join(', ') : isWish ? 'Your wish board' : ownerLabel;
  const destPhoto = dest ? photoForItem({ slug: destSlug, name: dest.place.name }) : null;
  const isOwner = board.ownerId === myId;
  const myRole: BoardRole | null = isOwner ? 'owner' : (people.find((p) => p.userId === myId && p.status === 'member')?.role ?? null);
  const editable = canEdit(myRole);
  const shared = isShared(people);
  const shareLine = sharedLabel(people, myId);
  const others = people.filter((p) => p.status === 'member' && p.userId !== myId).length;
  const ctx: ShareCtx = { shared, canEdit: editable, people, myId, hearts, loved: shared && loved, onHeart: heart, onNote: setNoteFor };
  const sortedGroups = ctx.loved ? byLoved(groups.map((g) => ({ ...g, id: g.item?.id ?? `p-${g.place.name}` })), hearts) : groups;

  return (
    <Share.Provider value={ctx}>
    <Screen
      noTopInset
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
    >
      {/* Cover: the destination's photo (or the one you chose); for a collection, its places as a collage */}
      <View style={{ minHeight: screenW * 0.92, backgroundColor: colors.sand, paddingTop: insets.top + 10, paddingBottom: 22, justifyContent: 'space-between' }}>
        <Cover items={board.items} cover={board.cover ?? destPhoto} isWish={isWish} name={board.name} />
        <View style={{ paddingHorizontal: GUTTER, flexDirection: 'row', justifyContent: 'space-between' }}>
          <BackButton onPhoto />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <IconCircle label="Share this board" onPress={share} style={{ borderWidth: 0 }}>
              <ShareIcon color={colors.ink} />
            </IconCircle>
            {/* Invite (the owner), or see who's on it (members). Want to go has its own "Going with someone?". */}
            {!isWish && (isOwner || shared) && (
              <IconCircle label={isOwner && !shared ? 'Invite a friend to this board' : 'Who’s on this board'} onPress={() => (isOwner && !shared ? setInviteOpen(true) : setMembersOpen(true))} style={{ borderWidth: 0 }}>
                <AddPersonIcon color={colors.ink} />
              </IconCircle>
            )}
            {isOwner && (
              <IconCircle label="Edit this board" onPress={() => router.push({ pathname: '/list/new', params: { id: board.id } })} style={{ borderWidth: 0 }}>
                <PencilIcon color={colors.ink} />
              </IconCircle>
            )}
          </View>
        </View>
        <View style={{ paddingHorizontal: GUTTER, marginTop: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {isWish && <WishStar size={12} color={colors.onDark} />}
            <Text variant="label" style={{ color: colors.onDark, opacity: 0.95 }}>
              {label}
            </Text>
          </View>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.displayBold, fontSize: 42, lineHeight: 46, color: colors.onDark, marginTop: 2 }}>
            {board.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
            <Text variant="small" style={{ color: colors.onDark }}>
              {boardCounts(board.items, board.layout)}
              {shared && shareLine ? '' : ' ·'}
            </Text>
            {shared && shareLine ? (
              // "You + Haz" / "Shared with 3" with their faces; tap to see who's on it.
              <Pressable
                onPress={() => setMembersOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={`${shareLine}${board.visibility === 'friends' ? ', followers can see' : ''}. See who’s on this board`}
                hitSlop={8}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
              >
                <FaceStack people={people} size={22} />
                <Text variant="small" style={{ color: colors.onDark, fontFamily: fonts.sansSemiBold }}>
                  {shareLine}
                  {board.visibility === 'friends' ? ' · Followers can see' : ''}
                </Text>
              </Pressable>
            ) : (
              <>
                {board.visibility === 'private' && <LockIcon color={colors.onDark} size={12} />}
                <Text variant="small" style={{ color: colors.onDark }}>
                  {board.visibility === 'friends' ? 'Followers can see' : 'Just me'}
                </Text>
              </>
            )}
          </View>
        </View>
      </View>

      {/* "+ Add to Crete" (destination) or "+ Add a place" (collection), small, at the top (owner, Nov 2026). */}
      <View style={{ paddingHorizontal: GUTTER, marginTop: 16, flexDirection: 'row', justifyContent: shared ? 'space-between' : 'flex-end', alignItems: 'center', gap: 10, minHeight: 36 }}>
        {/* On a shared board: newest first, or most loved (hearts) first. */}
        {shared && (
          <View style={{ flexDirection: 'row', gap: 14 }} accessibilityRole="tablist" accessibilityLabel="Order">
            {([['newest', 'Newest'], ['loved', 'Most loved']] as const).map(([k, t]) => {
              const on = (k === 'loved') === loved;
              return (
                <Pressable key={k} onPress={() => setLoved(k === 'loved')} accessibilityRole="tab" accessibilityState={{ selected: on }} hitSlop={8}>
                  <Text variant="small" style={{ fontFamily: on ? fonts.sansSemiBold : fonts.sans, color: on ? colors.ink : colors.muted, borderBottomWidth: on ? 2 : 0, borderBottomColor: colors.action, paddingBottom: 2 }}>
                    {t}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
        {editable && <AddPill label={isDest && dest ? `Add to ${dest.place.name}` : 'Add a place'} onPress={() => setSheet(isDest && dest ? 'spot' : 'place')} />}
      </View>

      {isDest ? (
        <View style={{ paddingHorizontal: GUTTER, marginTop: 12, gap: 26 }}>
          {!dest || dest.spots.length === 0 ? (
            <EmptyCard
              title={dest ? `Your ${dest.place.name} board` : 'Choose the place'}
              line={dest ? `Add hotels, restaurants and things to do in ${dest.place.name}.` : 'Add the place this board is about, then its hotels, restaurants and things to do.'}
              primary={!editable ? undefined : dest ? { title: `Add to ${dest.place.name}`, onPress: () => setSheet('spot') } : { title: 'Choose a place', onPress: () => setSheet('place') }}
              secondary={destSlug ? { title: `Open ${dest!.place.name}`, onPress: () => router.push(`/place/${destSlug}`) } : undefined}
            />
          ) : (
            <SpotSections spots={dest.spots} onRemove={remove} slug={destSlug} />
          )}
          {elsewhere.length > 0 && (
            <View style={{ gap: 10 }}>
              <SectionLabel colour={colors.muted} label="Elsewhere" />
              <Card style={{ paddingHorizontal: 14, paddingVertical: 4 }}>
                {elsewhere.map((x) => (
                  <SpotRow key={x.id} item={x} onRemove={() => remove(x.id)} showPlace />
                ))}
              </Card>
              <Text variant="small">These aren’t in {dest?.place.name}. {isOwner ? 'Make this board a collection to give each place its own section.' : `${ownerName} can make this board a collection to give each place its own section.`}</Text>
              {isOwner && (
                <Button title="Make it a collection" kind="outline" size="sm" disabled={busy} onPress={() => run(async () => {
                  await updateBoard(board.id, { layout: 'collection' });
                  if (dest && !dest.item) await addToBoard(board.id, { name: dest.place.name, country: dest.place.country, slug: dest.place.slug });
                })} />
              )}
            </View>
          )}
          {!!destSlug && dest && dest.spots.length > 0 && (
            <Pressable onPress={() => router.push(`/place/${destSlug}`)} accessibilityRole="link" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.sageSoft : colors.card })}>
              {!!destPhoto && (
                <View style={{ width: 52, height: 52, borderRadius: 10, overflow: 'hidden' }}>
                  <PhotoFill photo={destPhoto} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text variant="strong">More about {dest.place.name}</Text>
                <Text variant="tiny">Best time to go, where to stay and what friends said</Text>
              </View>
              <Text variant="link">→</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={{ paddingHorizontal: GUTTER, marginTop: 12, gap: 22 }}>
          {groups.length === 0 ? (
            <EmptyCard
              title="Nothing here yet"
              line={isWish ? 'Places you’d love to go. Tap “Want to go” on any place page, or add one here.' : 'Add the places for this board. Each gets its own section, with the hotels, restaurants and things to do you save there.'}
              primary={editable ? { title: 'Add a place', onPress: () => setSheet('place') } : undefined}
            />
          ) : (
            sortedGroups.map((g) => (
              <DestinationSection
                key={g.item?.id ?? `p-${g.place.name}`}
                group={g}
                width={screenW - GUTTER * 2}
                onRemove={remove}
                withPeople={g.item ? wishShares[g.item.id]?.map((p) => p.name) : undefined}
                onInvite={isWish && g.item ? () => setInviting(g.item) : undefined}
              />
            ))
          )}
        </View>
      )}

      {!!inviting && (
        <InviteSheet
          itemId={inviting.id}
          place={inviting.name}
          visible
          already={wishShares[inviting.id]?.map((p) => p.id)}
          onClose={() => setInviting(null)}
          onDone={() => {
            setInviting(null);
            fetchSharedWishes().then(setWishShares);
          }}
        />
      )}

      <View style={{ paddingHorizontal: GUTTER, marginTop: 10 }}>
        <ErrorNotice error={error} />
        {!!note && !sheet && <Text variant="small">{note}</Text>}
      </View>

      {!isWish && !isOwner && myRole && (
        // Anyone invited can leave; what they added stays.
        <View style={{ paddingHorizontal: GUTTER, marginTop: 26, alignItems: 'center' }}>
          {!confirming ? (
            <Pressable onPress={() => setConfirming(true)} accessibilityRole="button" hitSlop={10}>
              <Text variant="link">Leave this board</Text>
            </Pressable>
          ) : (
            <Notice tone="info">
              <Text variant="strong">Leave “{board.name}”?</Text>
              <Text variant="small" style={{ marginBottom: 12 }}>
                It won’t be in your Saved any more. Anything you added stays on the board.
              </Text>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Button title="Stay" kind="outline" style={{ flex: 1 }} onPress={() => setConfirming(false)} />
                <Button title={busy ? 'Leaving…' : 'Leave'} kind="accent" style={{ flex: 1 }} disabled={busy} onPress={leave} />
              </View>
            </Notice>
          )}
        </View>
      )}

      {!isWish && isOwner && (
        <View style={{ paddingHorizontal: GUTTER, marginTop: 26, alignItems: 'center' }}>
          {!confirming ? (
            <Pressable onPress={() => setConfirming(true)} accessibilityRole="button" hitSlop={10}>
              <Text variant="link">Delete this board</Text>
            </Pressable>
          ) : (
            <Notice>
              <Text variant="strong">Delete “{board.name}”?</Text>
              <Text variant="small" style={{ marginBottom: 12 }}>
                The board and everything on it will be removed{others > 0 ? `, for the ${others === 1 ? 'other person' : `${others} other people`} on it too (they’ll get a Postcard)` : ''}. Your trips aren’t affected. This can’t be undone.
              </Text>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Button title="Keep it" kind="outline" style={{ flex: 1 }} onPress={() => setConfirming(false)} />
                <Button title={busy ? 'Deleting…' : 'Delete'} kind="accent" style={{ flex: 1 }} disabled={busy} onPress={removeList} />
              </View>
            </Notice>
          )}
        </View>
      )}

      {/* The add sheet: the search box at the top, so the keyboard never covers the suggestions. */}
      <Modal visible={!!sheet} animationType="slide" presentationStyle="pageSheet" onRequestClose={closeSheet}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: GUTTER, paddingTop: 18, paddingBottom: 10 }}>
            <Text variant="heading">{sheet === 'spot' && dest ? `Add to ${dest.place.name}` : isDest && dest ? 'Add another place' : 'Add a place'}</Text>
            {/* "Cancel"/"Done", never adding anything by closing (owner, Nov 2026). */}
            <Pressable onPress={closeSheet} accessibilityRole="button" accessibilityLabel={sheet === 'spot' ? 'Done' : 'Cancel without adding'} hitSlop={10}>
              <Text variant="link">{sheet === 'spot' ? 'Done' : 'Cancel'}</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 12, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
            {sheet === 'spot' && dest ? (
              <>
                <Input value={spotQuery} onChangeText={setSpotQuery} placeholder="Hotels, food, things to do" accessibilityLabel={`Search ${dest.place.name}'s hotels, restaurants and things to do`} autoCorrect={false} autoFocus icon={<SearchIcon color={colors.muted} />} />
                <SpotChoices options={spotOptions(destSlug, spotQuery)} saved={savedNames} busy={busy} onAdd={addSpot} />
                <CustomSpot query={spotQuery} place={dest.place.name} saved={savedNames} busy={busy} onAdd={addSpot} />
                <Pressable onPress={() => setSheet('place')} accessibilityRole="button" style={{ paddingVertical: 8 }}>
                  <Text variant="link">Add a different place instead</Text>
                </Pressable>
              </>
            ) : convert && dest ? (
              <Card tone="sage" style={{ padding: 16, gap: 10 }}>
                <Text variant="subheading">Make “{board.name}” a collection?</Text>
                <Text variant="small" style={{ color: colors.ink }}>
                  It’s a board for {dest.place.name}. As a collection it can hold {dest.place.name} and {convert.name}, each with its own section and saved spots.
                </Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Button title="Make it a collection" kind="dark" size="sm" disabled={busy} onPress={makeCollection} style={{ flex: 1 }} />
                  <Button title="Not now" kind="outline" size="sm" onPress={() => setConvert(null)} style={{ flex: 1 }} />
                </View>
              </Card>
            ) : (
              <>
                <PlacePicker key={pickerKey} value={adding} onChange={(p) => { setAdding(p); setNote(null); }} places={places} accessibilityLabel="Search for a place to add" autoFocus />
                {!!note && <Text variant="small">{note}</Text>}
                <Button title="Add to board" kind="dark" disabled={busy || !adding?.name.trim()} onPress={addPlace} />
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {!isWish && (
        <>
          <MembersSheet
            visible={membersOpen}
            boardId={board.id}
            boardName={board.name}
            people={people}
            isOwner={isOwner}
            onClose={() => setMembersOpen(false)}
            onInvite={() => {
              setMembersOpen(false);
              setInviteOpen(true);
            }}
            onChanged={() => load(true)}
            onLeft={() => {
              setMembersOpen(false);
              goToSaved();
            }}
          />
          {isOwner && <BoardInviteSheet visible={inviteOpen} boardId={board.id} boardName={board.name} people={people} onClose={() => setInviteOpen(false)} onDone={() => load(true)} />}
          <NoteSheet
            item={noteFor}
            onClose={() => setNoteFor(null)}
            onSaved={() => {
              setNoteFor(null);
              load(true);
            }}
          />
        </>
      )}
    </Screen>
    </Share.Provider>
  );
}

/** Back where you came from, or to Saved when the board was opened directly (from a Postcard, say). */
const goToSaved = () => (router.canGoBack() ? router.back() : router.replace('/saved'));

/** The small outline "+ Add…" pill. */
function AddPill({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%', borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, paddingHorizontal: 14, paddingVertical: 8, opacity: pressed ? 0.8 : 1 })}
    >
      <PlusIcon color={colors.accentText} size={16} strokeWidth={2.2} />
      <Text variant="small" numberOfLines={1} style={{ color: colors.accentText, fontFamily: fonts.sansSemiBold, flexShrink: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** What to do with an empty board. */
function EmptyCard({ title, line, primary, secondary }: { title: string; line: string; primary?: { title: string; onPress: () => void }; secondary?: { title: string; onPress: () => void } }) {
  return (
    <Card tone="cream" style={{ padding: 22, alignItems: 'center', gap: 10 }}>
      <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.sageSoft, alignItems: 'center', justifyContent: 'center' }}>
        <WishStar size={22} />
      </View>
      <Text variant="subheading" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      <Text variant="small" style={{ textAlign: 'center' }}>
        {line}
      </Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
        {!!primary && <Button title={primary.title} kind="dark" size="sm" onPress={primary.onPress} />}
        {!!secondary && <Button title={secondary.title} kind="outline" size="sm" onPress={secondary.onPress} />}
      </View>
    </Card>
  );
}

/** A small heading with a coloured dot, like the destination pages ("● WHERE TO STAY"). */
function SectionLabel({ colour, label }: { colour: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityRole="header">
      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colour }} />
      <Text variant="label" style={{ color: colors.ink }}>
        {label}
      </Text>
    </View>
  );
}

/** A place's saved spots under Where to stay / Where to eat / Things to do. */
function SpotSections({ spots, onRemove, slug, compact = false }: { spots: BoardItem[]; onRemove: (id: string) => void; slug: string | null; compact?: boolean }) {
  const share = useContext(Share);
  return (
    <View style={{ gap: compact ? 12 : 22 }}>
      {SPOT_SECTIONS.map((s) => {
        const kinds = spots.filter((x) => s.kinds.includes(x.kind));
        const list = share.loved ? byLoved(kinds, share.hearts) : kinds;
        if (!list.length) return null;
        return (
          <View key={s.key} style={{ gap: 8 }}>
            <SectionLabel colour={PIN[s.key]} label={s.label} />
            <Card style={{ paddingHorizontal: 14, paddingVertical: 2 }}>
              {list.map((x, i) => (
                <SpotRow key={x.id} item={x} onRemove={() => onRemove(x.id)} slug={slug} first={i === 0} />
              ))}
            </Card>
          </View>
        );
      })}
    </View>
  );
}

/** A place on a collection: a photo banner (name, your score, × to remove), then its saved spots. */
function DestinationSection({
  group,
  width,
  onRemove,
  withPeople,
  onInvite,
}: {
  group: DestinationGroup<BoardItem>;
  width: number;
  onRemove: (id: string) => void;
  withPeople?: string[];
  onInvite?: () => void;
}) {
  const taste = useTaste();
  const share = useContext(Share);
  const slug = group.place.slug && placeSlugForItem({ slug: group.place.slug, name: group.place.name }) ? group.place.slug : placeSlugForItem({ slug: null, name: group.place.name });
  const photo = group.place.name ? photoForItem({ slug, name: group.place.name, id: group.item?.id }) : null;
  const score = slug ? taste.forSlug(slug)?.score : null;
  const n = group.spots.length;
  if (!group.place.name) {
    return (
      <View style={{ gap: 8 }}>
        <SectionLabel colour={colors.muted} label="Other saved spots" />
        <Card style={{ paddingHorizontal: 14, paddingVertical: 2 }}>
          {group.spots.map((x, i) => (
            <SpotRow key={x.id} item={x} onRemove={() => onRemove(x.id)} first={i === 0} />
          ))}
        </Card>
      </View>
    );
  }
  return (
    <View style={{ gap: 10 }}>
      <View>
        <Pressable
          disabled={!slug}
          onPress={() => slug && router.push(`/place/${slug}`)}
          accessibilityRole={slug ? 'link' : 'text'}
          accessibilityLabel={`${placeLabel(group.place)}${n ? `, ${n} saved ${n === 1 ? 'spot' : 'spots'}` : ''}${withPeople?.length ? `, going with ${withPeople.join(' and ')}` : ''}`}
          style={({ pressed }) => ({ opacity: pressed ? 0.92 : 1 })}
        >
          <View style={{ height: Math.round(width * 0.42), borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.sand, justifyContent: 'flex-end' }}>
            {photo ? (
              <PhotoFill photo={photo} />
            ) : (
              <LinearGradient colors={[colors.blushSoft, colors.accent]} style={{ position: 'absolute', inset: 0 }} />
            )}
            <Shade strength={0.62} />
            {score != null && (
              <View style={{ position: 'absolute', top: 10, left: 10 }}>
                <ScoreStamp score={score} size="sm" label={`Your score ${score}`} />
              </View>
            )}
            <View style={{ padding: 14 }}>
              <Text numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: 24, lineHeight: 28, color: colors.onDark }}>
                {group.place.name}
              </Text>
              <Text variant="tiny" style={{ color: colors.onDark, opacity: 0.92 }}>
                {[group.place.country !== group.place.name ? group.place.country : null, n ? `${n} saved ${n === 1 ? 'spot' : 'spots'}` : null].filter(Boolean).join(' · ')}
              </Text>
            </View>
          </View>
        </Pressable>
        {!!group.item && share.canEdit && (
          <Pressable
            onPress={() => onRemove(group.item!.id)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${group.place.name} from this board`}
            style={{ position: 'absolute', top: 10, right: 10, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 16, lineHeight: 18, color: colors.ink }}>×</Text>
          </Pressable>
        )}
      </View>
      {(!!withPeople?.length || onInvite) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <Text variant="tiny" numberOfLines={1} style={{ flex: 1, color: withPeople?.length ? colors.olive : colors.muted }}>
            {withPeople?.length ? `With ${withPeople.join(', ')}` : 'Just you'}
          </Text>
          {!!onInvite && (
            <Pressable onPress={onInvite} accessibilityRole="button" accessibilityLabel={`Invite people to ${group.place.name}`} hitSlop={8}>
              <Text variant="small" style={{ color: colors.accentText, fontFamily: fonts.sansSemiBold }}>
                + Invite
              </Text>
            </Pressable>
          )}
        </View>
      )}
      {!!group.item && <ItemFooter item={group.item} withHeart />}
      {n > 0 && <SpotSections spots={group.spots} onRemove={onRemove} slug={slug} compact />}
    </View>
  );
}

/** A heart on a shared board: tap to love it (again to take it back), with how many have. */
function HeartButton({ item }: { item: BoardItem }) {
  const share = useContext(Share);
  const h = share.hearts[item.id] ?? { count: 0, mine: false };
  return (
    <Pressable
      onPress={() => share.onHeart(item)}
      accessibilityRole="button"
      accessibilityState={{ selected: h.mine }}
      accessibilityLabel={`${h.mine ? 'You love' : 'Love'} ${item.name}${h.count ? `, ${h.count} ${h.count === 1 ? 'heart' : 'hearts'}` : ''}`}
      hitSlop={8}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 32, height: 32, justifyContent: 'center' }}
    >
      <HeartIcon color={h.mine ? colors.accentDeep : colors.muted} filled={h.mine} size={19} />
      {h.count > 0 && <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 13, color: h.mine ? colors.accentDeep : colors.muted }}>{h.count}</Text>}
    </Pressable>
  );
}

/**
 * Under something on a shared board: "Added by Haz" with their face, "Add a note" for people who can edit, and the
 * note itself ("Go in June" · Haz). On a board only you are on, just the note (if there is one).
 */
function ItemFooter({ item, withHeart = false }: { item: BoardItem; withHeart?: boolean }) {
  const share = useContext(Share);
  const by = share.shared ? addedByLine(item.addedBy, share.people, share.myId) : null;
  const byPerson = share.people.find((p) => p.userId === item.addedBy);
  const noteWho = item.note && share.shared && item.noteBy ? (item.noteBy === share.myId ? 'you' : firstName(share.people.find((p) => p.userId === item.noteBy)?.name ?? '')) : null;
  const addNote = share.shared && share.canEdit && !item.note;
  if (!by && !item.note && !addNote && !(withHeart && share.shared)) return null;
  return (
    <View style={{ gap: 6 }}>
      {(!!by || addNote || (withHeart && share.shared)) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 24 }}>
          {!!byPerson && <Face person={byPerson} size={18} />}
          {!!by && (
            <Text variant="tiny" numberOfLines={1} style={{ flexShrink: 1 }}>
              {by}
            </Text>
          )}
          {addNote && (
            <Pressable onPress={() => share.onNote(item)} accessibilityRole="button" accessibilityLabel={`Add a note to ${item.name}`} hitSlop={8}>
              <Text variant="tiny" style={{ color: colors.accentText, fontFamily: fonts.sansSemiBold }}>
                {by ? '· ' : ''}Add a note
              </Text>
            </Pressable>
          )}
          <View style={{ flex: 1 }} />
          {withHeart && share.shared && <HeartButton item={item} />}
        </View>
      )}
      {!!item.note && (
        <Pressable
          disabled={!share.canEdit}
          onPress={() => share.onNote(item)}
          accessibilityRole={share.canEdit ? 'button' : 'text'}
          accessibilityLabel={`Note${noteWho ? ` from ${noteWho}` : ''}: ${item.note}${share.canEdit ? '. Tap to edit' : ''}`}
          style={{ borderLeftWidth: 2, borderLeftColor: colors.sage, paddingLeft: 10, paddingVertical: 2 }}
        >
          <Text variant="small" style={{ fontFamily: fonts.displayItalic, color: colors.ink }}>
            “{item.note}”{noteWho ? <Text variant="tiny"> · {noteWho}</Text> : null}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

/** The cover: one photo, or a collage of up to three; a soft gradient with a star or letter when there are none. */
function Cover({ items, cover, isWish, name }: { items: BoardItem[]; cover: string | null; isWish: boolean; name: string }) {
  if (cover && cover in photos) {
    return (
      <>
        <PhotoFill photo={cover as PhotoName} />
        <LinearGradient colors={['rgba(0,0,0,0.28)', 'transparent']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 120 }} />
        <Shade strength={0.62} />
      </>
    );
  }
  const photosOf = destinationGroups(items)
    .filter((g) => g.place.name)
    .map((g) => photoForItem({ slug: g.place.slug, name: g.place.name, id: g.item?.id }))
    .filter((p): p is NonNullable<typeof p> => !!p);
  const unique = [...new Set(photosOf)].slice(0, 3);
  if (unique.length === 0) {
    return (
      <>
        <LinearGradient colors={isWish ? [colors.olive, colors.ink] : [colors.accent, colors.ink]} style={{ position: 'absolute', inset: 0 }} />
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', opacity: 0.25 }}>
          {isWish ? <WishStar size={120} color={colors.onDark} /> : <Text style={{ fontFamily: fonts.displayBold, fontSize: 160, color: colors.onDark }}>{name.trim()[0]?.toUpperCase()}</Text>}
        </View>
        <Shade strength={0.35} />
      </>
    );
  }
  return (
    <>
      <View style={{ position: 'absolute', inset: 0, flexDirection: 'row', gap: 2 }}>
        <View style={{ flex: 2 }}>
          <PhotoFill photo={unique[0]} />
        </View>
        {unique.length > 1 && (
          <View style={{ flex: 1, gap: 2 }}>
            {unique.slice(1).map((p) => (
              <View key={p} style={{ flex: 1 }}>
                <PhotoFill photo={p} />
              </View>
            ))}
          </View>
        )}
      </View>
      <LinearGradient colors={['rgba(0,0,0,0.28)', 'transparent']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 120 }} />
      <Shade strength={0.62} />
    </>
  );
}

/** A saved hotel, restaurant or thing to do: tap to open it (a hotel's page, else its place); × to remove. */
function SpotRow({ item, onRemove, slug, showPlace = false, first = false }: { item: BoardItem; onRemove: () => void; slug?: string | null; showPlace?: boolean; first?: boolean }) {
  const share = useContext(Share);
  const place = slug ?? item.parentSlug ?? item.slug;
  const open = () => {
    if (!place) return;
    if (item.kind === 'stay') router.push({ pathname: '/stay/[slug]', params: { slug: place, name: item.name } });
    else router.push(`/place/${place}`);
  };
  return (
    <View style={{ paddingVertical: 11, gap: 6, borderTopWidth: first ? 0 : 1, borderTopColor: colors.sand }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable
        disabled={!place}
        onPress={open}
        accessibilityRole={place ? 'link' : 'text'}
        accessibilityLabel={`${item.name}, ${KIND_LABEL[item.kind] ?? ''}${item.parentName ? ` in ${item.parentName}` : ''}`}
        style={{ flex: 1, gap: 1 }}
      >
        <Text variant="strong" numberOfLines={1} style={{ fontSize: 15 }}>
          {item.name}
        </Text>
        {(showPlace || item.kind === 'gem') && (
          <Text variant="tiny" numberOfLines={1}>
            {[item.kind === 'gem' ? 'Hidden gem' : showPlace ? KIND_LABEL[item.kind] : null, showPlace ? item.parentName : null].filter(Boolean).join(' · ')}
          </Text>
        )}
      </Pressable>
      {share.shared && <HeartButton item={item} />}
      {/* A 32-point box (48 with its slop), so the thin × is easy to hit. */}
      {share.canEdit && (
        <Pressable onPress={onRemove} accessibilityRole="button" accessibilityLabel={`Remove ${item.name} from this board`} hitSlop={8} style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 18, color: colors.muted }}>×</Text>
        </Pressable>
      )}
    </View>
    <ItemFooter item={item} />
    </View>
  );
}

/** "Add to Crete": the place's hotels, restaurants and things to do, each with + (or ✓ once saved). */
function SpotChoices({ options, saved, busy, onAdd }: { options: SpotOption[]; saved: Set<string>; busy: boolean; onAdd: (o: SpotOption) => void }) {
  if (!options.length) return null;
  return (
    <Card style={{ paddingHorizontal: 14, paddingVertical: 2 }}>
      {options.map((o, i) => {
        const on = saved.has(o.name.trim().toLowerCase());
        return (
          <Pressable
            key={`${o.kind}-${o.name}`}
            disabled={on || busy}
            onPress={() => onAdd(o)}
            accessibilityRole="button"
            accessibilityState={{ disabled: on }}
            accessibilityLabel={`${o.name}, ${KIND_LABEL[o.kind]}. ${on ? 'Saved' : 'Add to this board'}`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: colors.sand, opacity: pressed ? 0.7 : 1 })}
          >
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: PIN[o.kind === 'gem' ? 'do' : o.kind] ?? colors.muted }} />
            <View style={{ flex: 1 }}>
              <Text variant="strong" numberOfLines={1} style={{ fontSize: 15 }}>
                {o.name}
              </Text>
              <Text variant="tiny" numberOfLines={1}>
                {[KIND_LABEL[o.kind], o.line].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: on ? 14 : 20, color: on ? colors.olive : colors.accentText }}>{on ? 'Saved ✓' : '+'}</Text>
          </Pressable>
        );
      })}
    </Card>
  );
}

/** Not in our lists? Add what you typed as a stay, a place to eat or a thing to do. */
function CustomSpot({ query, place, saved, busy, onAdd }: { query: string; place: string; saved: Set<string>; busy: boolean; onAdd: (o: SpotOption) => void }) {
  const name = query.trim();
  if (name.length < 2 || saved.has(name.toLowerCase())) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text variant="small">
        Not listed? Add “{name}” in {place} as:
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(['stay', 'eat', 'do'] as const).map((k) => (
          <Button key={k} title={k === 'stay' ? 'A stay' : k === 'eat' ? 'Somewhere to eat' : 'A thing to do'} kind="outline" size="sm" disabled={busy} onPress={() => onAdd({ name, kind: k, line: null })} />
        ))}
      </View>
    </View>
  );
}
