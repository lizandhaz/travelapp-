import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { ListCover, WishStar } from '@/components/lists';
import { Text } from '@/components/Text';
import { BackButton, Button, Card, ErrorNotice, PageTitle, Screen } from '@/components/ui';
import { colors, fonts, GUTTER, radius } from '@/constants/theme';
import { boardDestination, isSamePlace } from '@/lib/boardShape';
import { addToBoard, boardMeta, updateBoard, ensureWishList, fetchBoards, fetchBoardsById, findOnBoard, removeFromBoard, WISH_LIST_NAME, type Board, type ItemKind, type SavePlace } from '@/lib/boards';
import { firstName } from '@/lib/boardPeople';
import { fetchMemberships, type Membership } from '@/lib/boardSharing';

/**
 * "Save to a list" from a place page (?place=…&country=…&slug=…):
 * tick the lists it should be on, or start a new one.
 */
const KIND_WORD: Record<string, string> = { stay: 'A place to stay', eat: 'Somewhere to eat', do: 'Something to do', gem: 'A hidden gem' };

export default function SaveToList() {
  const { place, country = '', slug, kind, parent, parentSlug } = useLocalSearchParams<{
    place: string;
    country?: string;
    slug?: string;
    /** A spot in a place (stay, eat, do, gem) rather than a place; parent is the place it's in. */
    kind?: ItemKind;
    parent?: string;
    parentSlug?: string;
  }>();
  const spot = !!kind && kind !== 'place';
  const target: SavePlace = { name: place ?? '', country, slug: slug || null, kind: spot ? kind : 'place', parentName: spot ? parent || null : null, parentSlug: spot ? parentSlug || null : null };
  // The place this is in (the place itself, or a hotel's place), to match a one-place board's destination.
  const targetPlace = spot ? { name: parent ?? '', slug: parentSlug || null } : { name: place ?? '', slug: slug || null };
  const [boards, setBoards] = useState<Board[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string } | null>(null);

  // Boards friends shared with you that you can edit (owner, 4 Dec 2026).
  const [shared, setShared] = useState<{ boards: Board[]; memberships: Membership[] }>({ boards: [], memberships: [] });
  const loadShared = useCallback(async () => {
    const m = (await fetchMemberships()).filter((x) => x.status === 'member' && x.role === 'editor');
    setShared({ boards: await fetchBoardsById(m.map((x) => x.boardId)), memberships: m });
  }, []);
  const load = useCallback(() => {
    fetchBoards()
      .then(setBoards)
      .catch((e: Error) => setError({ message: e.message }));
    loadShared();
  }, [loadShared]);
  useFocusEffect(load);

  const wish = boards?.find((b) => b.kind === 'wish');
  const lists = boards?.filter((b) => b.kind !== 'wish') ?? [];

  async function toggle(board: Board | undefined) {
    const key = board?.id ?? 'wish';
    setBusyId(key);
    setError(null);
    try {
      const id = board?.id ?? (await ensureWishList());
      const item = board ? findOnBoard(board, target) : undefined;
      if (item) await removeFromBoard(item.id);
      else {
        await addToBoard(id, target);
        // Something from another place on a one-place board: it becomes a collection, keeping its place as a section.
        // (Only on your own boards: a board shared with you keeps its type, and the thing sits under "Elsewhere".)
        const dest = board?.layout === 'destination' && boards?.some((b) => b.id === board.id) ? boardDestination(board.items) : null;
        if (board && dest && !isSamePlace(dest.place, targetPlace)) {
          await updateBoard(board.id, { layout: 'collection' });
          if (!dest.item) await addToBoard(board.id, { name: dest.place.name, country: dest.place.country, slug: dest.place.slug });
        }
      }
      setBoards(await fetchBoards());
      await loadShared();
    } catch (e) {
      setError({ message: e instanceof Error ? e.message : 'Something went wrong.' });
    } finally {
      setBusyId(null);
    }
  }

  const row = (board: Board | undefined, title: string, meta: string, isWish = false) => {
    const on = !!board && !!findOnBoard(board, target);
    const key = board?.id ?? 'wish';
    return (
      <Pressable
        key={key}
        onPress={() => toggle(board)}
        disabled={busyId !== null}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: on, busy: busyId === key }}
        accessibilityLabel={`${title}, ${meta}`}
      >
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderColor: on ? colors.action : colors.line }}>
          {board && board.items.length ? (
            <ListCover board={board} style={{ width: 52, borderRadius: radius.sm + 4 }} />
          ) : (
            <View style={{ width: 52, height: 52, borderRadius: radius.sm + 4, backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}>
              {isWish ? <WishStar size={20} /> : <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.muted }}>{title[0]?.toUpperCase()}</Text>}
            </View>
          )}
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {isWish && <WishStar />}
              <Text variant="strong" numberOfLines={1}>
                {title}
              </Text>
            </View>
            <Text variant="tiny">{meta}</Text>
          </View>
          {busyId === key ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                borderWidth: 1.5,
                borderColor: on ? colors.action : colors.line,
                backgroundColor: on ? colors.action : colors.card,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {on && <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 14, lineHeight: 16, color: colors.onDark }}>✓</Text>}
            </View>
          )}
        </Card>
      </Pressable>
    );
  };

  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14 }}>
        <BackButton />
      </View>
      <PageTitle label="Save to a board">
        <Text variant="title">{place}</Text>
        {spot && !!parent && (
          <Text variant="small" style={{ marginTop: 4 }}>
            {KIND_WORD[kind!] ?? 'Spot'} in {parent}. It goes under {parent} on a board that has it.
          </Text>
        )}
      </PageTitle>
      {!boards && !error ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
          {row(wish, WISH_LIST_NAME, wish ? boardMeta(wish) : 'Places you’d love to go', true)}
          {lists.map((b) => {
            const dest = b.layout === 'destination' ? boardDestination(b.items) : null;
            const other = dest && !isSamePlace(dest.place, targetPlace) && !findOnBoard(b, target);
            return row(b, b.name, dest ? `${dest.place.name} · ${other ? 'adding this makes it a collection' : boardMeta(b)}` : boardMeta(b));
          })}
          {shared.boards.length > 0 && (
            <Text variant="label" style={{ marginTop: 10 }}>
              Shared with you
            </Text>
          )}
          {shared.boards.map((b) => {
            const m = shared.memberships.find((x) => x.boardId === b.id);
            return row(b, b.name, `${m ? `${firstName(m.ownerName)}’s board` : 'Shared'} · ${boardMeta(b).split(' · ')[0]}`);
          })}
          <ErrorNotice error={error} />
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
            <Button
              title="+ New board"
              kind="outline"
              style={{ flex: 1 }}
              onPress={() =>
                router.push({
                  pathname: '/list/new',
                  params: { place: target.name, country: target.country, slug: target.slug ?? '', kind: target.kind ?? 'place', parent: target.parentName ?? '', parentSlug: target.parentSlug ?? '' },
                })
              }
            />
            <Button title="Done" style={{ flex: 1 }} onPress={() => router.back()} />
          </View>
        </View>
      )}
    </Screen>
  );
}
