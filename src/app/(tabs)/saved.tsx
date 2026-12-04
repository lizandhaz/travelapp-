import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { SavedTripCard } from '@/components/cards';
import { useSavedTrips } from '@/lib/reactions';
import { Face, JoinBoardSheet } from '@/components/BoardSharing';
import { ListCover, WishStar } from '@/components/lists';
import { LovedHotelsCover } from '@/components/profile';
import { Text } from '@/components/Text';
import { Button, Card, PageTitle, Screen } from '@/components/ui';
import { colors, GUTTER, radius, appWidth } from '@/constants/theme';
import { useTaste } from '@/lib/taste';
import { boardMeta, ensureWishList, fetchBoards, fetchBoardsById, WISH_LIST_NAME, type Board } from '@/lib/boards';
import { firstName } from '@/lib/boardPeople';
import { boardCounts } from '@/lib/boardShape';
import { answerBoardInvite, fetchMemberships, type Membership } from '@/lib/boardSharing';
import { refreshUnread } from '@/lib/postcardsLive';

/**
 * Saved: your "Want to go" list, the lists you've made, boards friends have shared with you (and invites to answer;
 * owner, 4 Dec 2026), and friends' trips you've saved.
 */
export default function Saved() {
  const [boards, setBoards] = useState<Board[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [sharedBoards, setSharedBoards] = useState<Board[]>([]);
  const [joining, setJoining] = useState(false);
  const [answering, setAnswering] = useState<string | null>(null);

  const load = useCallback((isActive: () => boolean = () => true) => {
    fetchBoards()
      .then((b) => {
        if (!isActive()) return;
        setBoards(b);
        setError(null);
      })
      .catch((e: Error) => isActive() && setError(e.message));
    // Boards shared with you (nothing before the database update).
    fetchMemberships().then(async (m) => {
      const shared = await fetchBoardsById(m.filter((x) => x.status === 'member').map((x) => x.boardId));
      if (!isActive()) return;
      setMemberships(m);
      setSharedBoards(shared);
    });
  }, []);

  async function answer(m: Membership, accept: boolean) {
    setAnswering(m.boardId);
    try {
      await answerBoardInvite(m.boardId, accept);
      refreshUnread().catch(() => {});
      if (accept) router.push(`/list/${m.boardId}`);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setAnswering(null);
    }
  }

  // Reload each time Saved comes into view, so changes made elsewhere show up.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      load(() => active);
      return () => {
        active = false;
      };
    }, [load]),
  );

  const savedTrips = useSavedTrips();
  const { lovedHotels } = useTaste();
  const half = Math.floor((appWidth() - GUTTER * 2 - 14) / 2);
  const wish = boards?.find((b) => b.kind === 'wish') ?? null;
  const lists = boards?.filter((b) => b.kind !== 'wish') ?? [];
  const invites = memberships.filter((m) => m.status === 'invited');
  const membershipOf = (id: string) => memberships.find((m) => m.boardId === id);

  async function openWish() {
    if (wish) return router.push(`/list/${wish.id}`);
    setOpening(true);
    try {
      router.push(`/list/${await ensureWishList()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setOpening(false);
    }
  }

  return (
    <Screen tabBar>
      <PageTitle label="Saved" right={<Button title="+ New board" size="sm" onPress={() => router.push('/list/new')} />}>
        <AccentTitle before="Your" accent="boards" />
      </PageTitle>

      {error ? (
        <Card style={{ marginHorizontal: GUTTER, padding: 16, gap: 8 }}>
          <Text variant="body">{error}</Text>
          <Pressable accessibilityRole="button" onPress={() => load()} hitSlop={8}>
            <Text variant="link">Try again</Text>
          </Pressable>
        </Card>
      ) : !boards ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <View style={{ paddingHorizontal: GUTTER, gap: 22 }}>
          <Pressable
            onPress={openWish}
            disabled={opening}
            accessibilityRole="button"
            accessibilityLabel={`${WISH_LIST_NAME}, ${wish ? boardMeta(wish) : 'no places yet'}`}
          >
            <Card tone="cream" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12 }}>
              {wish ? (
                <ListCover board={wish} style={{ width: 76, borderRadius: radius.md }} />
              ) : (
                <View style={{ width: 76, height: 76, borderRadius: radius.md, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
                  <WishStar size={26} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {/* The star once: beside the name only when a photo, not the big star, fills the tile. */}
                  {!!wish && <WishStar />}
                  <Text variant="subheading">{WISH_LIST_NAME}</Text>
                </View>
                <Text variant="small">{wish && wish.items.length ? boardMeta(wish) : 'Places you’d love to go. Save them from any place page.'}</Text>
              </View>
              {opening && <ActivityIndicator color={colors.accent} />}
            </Card>
          </Pressable>

          <View style={{ gap: 14 }}>
            <Text variant="heading" accessibilityRole="header">
              Made by you
            </Text>
            {/* New boards start from "+ New board" at the top (there used to be a second "New board" tile here too). */}
            {lists.length === 0 && lovedHotels.length === 0 && (
              <Text variant="small">Group places you’d love to go, like “Greek islands” or “Summer 2027”. Start one with + New board.</Text>
            )}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
              {lists.map((b) => (
                <Pressable key={b.id} style={{ width: '47%' }} onPress={() => router.push(`/list/${b.id}`)} accessibilityRole="button" accessibilityLabel={`${b.name}, ${boardMeta(b)}`}>
                  <ListCover board={b} />
                  <Text variant="strong" numberOfLines={1} style={{ marginTop: 8 }}>
                    {b.name}
                  </Text>
                  <Text variant="tiny">{boardMeta(b)}</Text>
                </Pressable>
              ))}
              {/* "Hotels I love": a board that makes itself once you've loved a hotel (owner, Nov 2026). */}
              {lovedHotels.length > 0 && (
                <Pressable style={{ width: '47%' }} onPress={() => router.push('/hotels')} accessibilityRole="button" accessibilityLabel={`Hotels I love, ${lovedHotels.length} ${lovedHotels.length === 1 ? 'hotel' : 'hotels'}`}>
                  <View style={{ aspectRatio: 1, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.sand }}>
                    <LovedHotelsCover hotels={lovedHotels} />
                  </View>
                  <Text variant="strong" numberOfLines={1} style={{ marginTop: 8 }}>
                    Hotels I love
                  </Text>
                  <Text variant="tiny">
                    {lovedHotels.length} {lovedHotels.length === 1 ? 'hotel' : 'hotels'}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* Boards friends invited you to: invites first (Accept / Decline), then the boards. */}
          <View style={{ gap: 14 }}>
            <Text variant="heading" accessibilityRole="header">
              Shared with you
            </Text>
            {invites.map((m) => (
              <Card key={m.boardId} tone="cream" style={{ padding: 14, gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Face person={{ name: m.ownerName, avatarPath: m.ownerAvatar }} size={42} />
                  <Text variant="body" style={{ flex: 1, fontSize: 15 }}>
                    <Text variant="strong">{m.ownerName}</Text> invited you to <Text variant="strong">{m.boardName}</Text>
                    {m.role === 'viewer' ? ' (to look)' : ''}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Button title="Accept" kind="accent" size="sm" style={{ flex: 1 }} disabled={answering === m.boardId} onPress={() => answer(m, true)} accessibilityLabel={`Accept the invite to ${m.boardName}`} />
                  <Button title="Decline" kind="outline" size="sm" style={{ flex: 1 }} disabled={answering === m.boardId} onPress={() => answer(m, false)} accessibilityLabel={`Decline the invite to ${m.boardName}`} />
                </View>
              </Card>
            ))}
            {sharedBoards.length === 0 && invites.length === 0 && <Text variant="small">Boards friends invite you to plan together show here.</Text>}
            {sharedBoards.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
                {sharedBoards.map((b) => {
                  const m = membershipOf(b.id);
                  const meta = `${boardCounts(b.items, b.layout)} · ${m ? `${firstName(m.ownerName)}’s` : 'Shared'}`;
                  return (
                    <Pressable key={b.id} style={{ width: '47%' }} onPress={() => router.push(`/list/${b.id}`)} accessibilityRole="button" accessibilityLabel={`${b.name}, ${meta}, shared with you`}>
                      <ListCover board={b} />
                      {!!m && (
                        <View style={{ position: 'absolute', top: 8, right: 8 }}>
                          <Face person={{ name: m.ownerName, avatarPath: m.ownerAvatar }} size={26} ring />
                        </View>
                      )}
                      <Text variant="strong" numberOfLines={1} style={{ marginTop: 8 }}>
                        {b.name}
                      </Text>
                      <Text variant="tiny">{meta}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
            <Pressable onPress={() => setJoining(true)} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-start' }}>
              <Text variant="link">Join a board with a code</Text>
            </Pressable>
          </View>

          {savedTrips.length > 0 && (
            <View style={{ gap: 14 }}>
              <Text variant="heading" accessibilityRole="header">
                Friends’ trips
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
                {savedTrips.map((id) => (
                  <SavedTripCard key={id} id={id} width={half} />
                ))}
              </View>
            </View>
          )}
        </View>
      )}
      <JoinBoardSheet visible={joining} onClose={() => setJoining(false)} />
    </Screen>
  );
}
