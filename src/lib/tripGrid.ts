/**
 * How a profile's trips are laid out (owner, Nov 2026: "a grid of photo postcards… curated, not like a spreadsheet").
 * Pure, tested in tests/tripGrid.test.mjs. The first trip is a big postcard across the page; the rest sit in two
 * columns, staggered (tall beside short, then swapped) so the columns end level. Nothing is ever left alone in half a
 * row: an odd one out becomes a wide postcard.
 */
export type GridBlock<T> =
  /** One postcard across the page. `big` = the first trip of all. */
  | { kind: 'wide'; item: T; big: boolean }
  /** Two side by side, the same height. */
  | { kind: 'pair'; left: T; right: T }
  /** Four in two columns: tall over short beside short over tall (`flip` swaps the sides). Read a, b, c, d. */
  | { kind: 'stagger'; left: [T, T]; right: [T, T]; flip: boolean };

export function gridBlocks<T>(items: T[], hero: boolean): GridBlock<T>[] {
  const out: GridBlock<T>[] = [];
  let rest = items;
  let tail: T | null = null;
  if (hero && rest.length) {
    out.push({ kind: 'wide', item: rest[0], big: true });
    rest = rest.slice(1);
    // An odd one out after the big postcard goes last, as a wide one.
    if (rest.length % 2) {
      tail = rest[rest.length - 1];
      rest = rest.slice(0, -1);
    }
  } else if (rest.length % 2) {
    out.push({ kind: 'wide', item: rest[0], big: false });
    rest = rest.slice(1);
  }
  let flip = false;
  for (let i = 0; i < rest.length; ) {
    if (rest.length - i >= 4) {
      out.push({ kind: 'stagger', left: [rest[i], rest[i + 2]], right: [rest[i + 1], rest[i + 3]], flip });
      flip = !flip;
      i += 4;
    } else {
      out.push({ kind: 'pair', left: rest[i], right: rest[i + 1] });
      i += 2;
    }
  }
  if (tail != null) out.push({ kind: 'wide', item: tail, big: false });
  return out;
}

/** How many trips a block shows. */
export const blockSize = <T,>(b: GridBlock<T>) => (b.kind === 'wide' ? 1 : b.kind === 'pair' ? 2 : 4);

/** Trips grouped under their year, in the order given ("2026", then "2025"…). */
export function byYear<T>(items: T[], yearOf: (t: T) => string): { year: string; items: T[] }[] {
  const out: { year: string; items: T[] }[] = [];
  for (const t of items) {
    const y = yearOf(t);
    const last = out[out.length - 1];
    if (last && last.year === y) last.items.push(t);
    else out.push({ year: y, items: [t] });
  }
  return out;
}
