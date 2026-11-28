/**
 * How a board is laid out (owner, Nov 2026): a destination board is about one place ("Crete 2027") and holds that place's
 * hotels, restaurants and things to do; a collection board holds several places, each with its saved spots underneath.
 * Pure functions (tests/boardShape.test.mjs).
 */

export type BoardLayout = 'destination' | 'collection';
type SpotKind = 'place' | 'stay' | 'eat' | 'do' | 'gem';
type Item = { id: string; slug: string | null; name: string; country: string; kind: SpotKind; parentName: string | null; parentSlug: string | null };

/** A place on a board, with its own item (when the place itself was saved) and the spots saved in it. */
export type DestinationGroup<T extends Item = Item> = {
  place: { name: string; country: string; slug: string | null };
  /** The place's own item, or null when only spots in it were saved. */
  item: T | null;
  spots: T[];
};

const key = (s: string | null | undefined) =>
  (s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

/**
 * A board's places, in the order they were saved (newest first), each with its spots. A spot joins its place by page or
 * name; spots whose place isn't saved get a group of their own (from the place they're in); spots with no place at all
 * share a group with an empty name.
 */
export function destinationGroups<T extends Item>(items: T[]): DestinationGroup<T>[] {
  const groups: DestinationGroup<T>[] = [];
  const find = (name: string | null, slug: string | null) => groups.find((g) => (slug && g.place.slug === slug) || key(g.place.name) === key(name));
  for (const i of items) {
    if (i.kind !== 'place') continue;
    const g = find(i.name, i.slug);
    if (g) {
      g.item ??= i;
      g.place = { name: i.name, country: i.country, slug: i.slug ?? g.place.slug };
    } else groups.push({ place: { name: i.name, country: i.country, slug: i.slug }, item: i, spots: [] });
  }
  for (const i of items) {
    if (i.kind === 'place') continue;
    const g = find(i.parentName, i.parentSlug);
    if (g) g.spots.push(i);
    else groups.push({ place: { name: i.parentName ?? '', country: i.country, slug: i.parentSlug }, item: null, spots: [i] });
  }
  return groups;
}

/** The place a destination board is about: its saved place, or the place most of its spots are in. */
export function boardDestination<T extends Item>(items: T[]): DestinationGroup<T> | null {
  const groups = destinationGroups(items).filter((g) => g.place.name);
  return groups.find((g) => g.item) ?? [...groups].sort((a, b) => b.spots.length - a.spots.length)[0] ?? null;
}

/** Spots in sections, in the destination pages' order (hidden gems sit with things to do). */
export const SPOT_SECTIONS: { key: 'stay' | 'eat' | 'do'; label: string; kinds: SpotKind[] }[] = [
  { key: 'stay', label: 'Where to stay', kinds: ['stay'] },
  { key: 'eat', label: 'Where to eat', kinds: ['eat'] },
  { key: 'do', label: 'Things to do', kinds: ['do', 'gem'] },
];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Clear counts for a board's header and tile: "1 hotel · 2 restaurants" (destination) or "3 destinations · 8 spots"
 * (collection); "Nothing saved yet" when empty.
 */
export function boardCounts(items: Item[], layout: BoardLayout): string {
  if (layout === 'destination') {
    const dest = boardDestination(items);
    const mine = dest ? new Set(dest.spots.map((s) => s.id)) : new Set<string>();
    const spots = items.filter((i) => i.kind !== 'place');
    const own = dest ? dest.spots : spots;
    const count = (kinds: SpotKind[]) => own.filter((s) => kinds.includes(s.kind)).length;
    const parts = [
      count(['stay']) && plural(count(['stay']), 'hotel', 'hotels'),
      count(['eat']) && plural(count(['eat']), 'restaurant', 'restaurants'),
      count(['do']) && plural(count(['do']), 'thing to do', 'things to do'),
      count(['gem']) && plural(count(['gem']), 'hidden gem', 'hidden gems'),
    ].filter(Boolean) as string[];
    const elsewhere = spots.filter((s) => !mine.has(s.id)).length;
    if (elsewhere && dest) parts.push(`${elsewhere} elsewhere`);
    return parts.length ? parts.join(' · ') : 'Nothing saved yet';
  }
  const groups = destinationGroups(items).filter((g) => g.place.name);
  const spots = items.filter((i) => i.kind !== 'place').length;
  if (!groups.length && !spots) return 'No places yet';
  return [plural(groups.length, 'destination', 'destinations'), spots ? plural(spots, 'spot', 'spots') : null].filter(Boolean).join(' · ');
}

/** Can this board be a one-place board? Only with at most one place on it. */
export function canBeDestination(items: Item[]): boolean {
  return destinationGroups(items).filter((g) => g.place.name).length <= 1;
}

/** Is this place the board's destination (same page, or same name ignoring case and accents)? */
export function isSamePlace(a: { name: string; slug?: string | null }, b: { name: string; slug?: string | null }): boolean {
  return (!!a.slug && a.slug === b.slug) || key(a.name) === key(b.name);
}
