import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { addToBoard, ensureWishList, fetchBoards, findOnBoard, removeFromBoard, type Board, type SavePlace } from './boards';

/**
 * Is this place on your "Want to go" list? `toggle()` adds or removes it in one tap.
 * Re-checks each time the screen comes into view (in case it changed on Saved).
 */
export function useWantToGo(place: SavePlace) {
  const [itemId, setItemId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { name, country } = place;

  const refresh = useCallback(async () => {
    const wish = (await fetchBoards()).find((b) => b.kind === 'wish');
    setItemId((wish && findOnBoard(wish, { name, country })?.id) ?? null);
    setReady(true);
  }, [name, country]);

  useFocusEffect(
    useCallback(() => {
      refresh().catch(() => setReady(true));
    }, [refresh]),
  );

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const wasSaved = !!itemId;
    setItemId(wasSaved ? null : 'saving'); // show the change straight away
    try {
      if (wasSaved) {
        // Remove it, even if we hadn't learnt its id yet: look it up first.
        let id = itemId !== 'saving' ? itemId : null;
        if (!id) {
          const wish = (await fetchBoards()).find((b) => b.kind === 'wish');
          id = (wish && findOnBoard(wish, { name, country })?.id) ?? null;
        }
        if (id) await removeFromBoard(id);
      } else await addToBoard(await ensureWishList(), place);
      await refresh();
    } catch (e) {
      setItemId(wasSaved ? itemId : null);
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return { saved: !!itemId, itemId: itemId && itemId !== 'saving' ? itemId : null, ready, busy, error, toggle };
}

/**
 * Want to go for many places at once (the feed: one load of your board for every post, not one each). `isOn(place)`
 * answers straight away; `toggle(place)` shows the change at once and puts it back if saving fails.
 */
export function useWishBoard() {
  const [wish, setWish] = useState<Board | null>(null);
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const key = (p: { name: string; country: string }) => `${p.name.trim().toLowerCase()}|${p.country.trim().toLowerCase()}`;

  const refresh = useCallback(async () => {
    const board = (await fetchBoards()).find((b) => b.kind === 'wish') ?? null;
    setWish(board);
    setPending({});
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh().catch(() => {});
    }, [refresh]),
  );

  const isOn = (p: SavePlace) => pending[key(p)] ?? (!!wish && !!findOnBoard(wish, p));

  async function toggle(p: SavePlace) {
    const k = key(p);
    if (busy[k]) return;
    const was = isOn(p);
    setPending((s) => ({ ...s, [k]: !was }));
    setBusy((s) => ({ ...s, [k]: true }));
    try {
      if (was) {
        const board = (await fetchBoards()).find((b) => b.kind === 'wish');
        const item = board && findOnBoard(board, p);
        if (item) await removeFromBoard(item.id);
      } else await addToBoard(await ensureWishList(), p);
      await refresh();
    } catch {
      setPending((s) => ({ ...s, [k]: was }));
    } finally {
      setBusy((s) => ({ ...s, [k]: false }));
    }
  }

  return { isOn, isBusy: (p: SavePlace) => !!busy[key(p)], toggle };
}
