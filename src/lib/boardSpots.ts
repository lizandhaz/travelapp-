import { placeDetails } from './placeDetails';
import { staysFor } from './placeStays';
import { stayMatchRank } from './stayQuery';

/** Something you can save to a destination board: one of the place's hotels, restaurants or things to do. */
export type SpotOption = { name: string; kind: 'stay' | 'eat' | 'do' | 'gem'; line: string | null };

/**
 * A place's hotels, restaurants and things to do, for "Add to Crete" on a destination board: what's typed (forgiving
 * of slips, lib/stayQuery.ts), or with nothing typed a few of each (hand-picked hotels first).
 */
export function spotOptions(slug: string | null, query: string, limit = 24): SpotOption[] {
  if (!slug) return [];
  const d = placeDetails[slug];
  const stays = staysFor(slug);
  const all: (SpotOption & { picked: boolean })[] = [
    ...stays.map((s) => ({ name: s.name, kind: 'stay' as const, line: [s.type, s.area].filter(Boolean).join(' · ') || null, picked: s.source === 'page' || s.source === 'catalog' })),
    ...(d?.eats ?? []).map((e) => ({ name: e.name, kind: 'eat' as const, line: e.what, picked: true })),
    ...(d?.dos ?? []).map((x) => ({ name: x.name, kind: x.gem ? ('gem' as const) : ('do' as const), line: x.what, picked: true })),
  ];
  const q = query.trim();
  if (q.length < 2) {
    const take = (kinds: string[], n: number) => all.filter((o) => kinds.includes(o.kind) && o.picked).slice(0, n);
    return [...take(['stay'], 5), ...take(['eat'], 4), ...take(['do', 'gem'], 4)].map(({ picked, ...o }) => (void picked, o));
  }
  return all
    .map((o, i) => ({ o, i, r: stayMatchRank(q, { name: o.name, where: o.line ?? '' }) }))
    .filter((x): x is { o: SpotOption & { picked: boolean }; i: number; r: number } => x.r != null)
    .sort((a, b) => a.r - b.r || Number(b.o.picked) - Number(a.o.picked) || a.i - b.i)
    .slice(0, limit)
    .map(({ o: { picked, ...o } }) => (void picked, o));
}
