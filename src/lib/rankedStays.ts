import { plain } from './knownPlaces';
import { isLoved } from './lovedHotels';
import { stayKind } from './placeFeatures';
import { canScoreStay, staysFor, type PlaceStay } from './placeStays';
import type { useTaste } from './taste';

export type RankedStay = PlaceStay & {
  /** You marked it as loved. */
  loved: boolean;
  /** Added by you: no page of its own yet. */
  custom: boolean;
  against: boolean;
};

const isPicked = (s: PlaceStay) => s.source === 'page' || s.source === 'catalog';

/**
 * A place's stays in the order you see them on its page and on "See all stays" (owner, Nov 2026): every stay we know
 * (lib/placeStays.ts) plus hotels you added yourself for this place; hotels you love first ("♥ You loved this"), then
 * your score, best first, each with its main reason. `first` (names from a topic search) go to the very top.
 * "We think you'd like it" goes to the best one you haven't loved yet, only when it's 8 or more for you.
 */
export function rankStays(taste: ReturnType<typeof useTaste>, slug: string, first: string[] = []): RankedStay[] {
  const personal = taste.profile.evidence > 0;
  // Hotel taste counts as soon as we know any, even with no trips yet.
  const stayPersonal = personal || taste.knowsHotels;
  const lovedHere = taste.lovedHotels.filter((h) => h.slug === slug);
  const known = staysFor(slug);
  const yours: PlaceStay[] = lovedHere
    .filter((h) => !known.some((s) => plain(s.name) === plain(h.name)))
    .map((h) => ({ name: h.name, type: 'Hotel', match: null, featured: false, sub: 'Added by you', because: null, score: null, photo: null, source: 'guide' as const }));
  const stays: RankedStay[] = [...yours, ...known]
    .map((s) => {
      const loved = isLoved(lovedHere, s.name);
      const scored = canScoreStay(s);
      const why = stayPersonal && scored ? taste.stayWhy(s, slug) : null;
      return { ...s, loved, custom: yours.includes(s), score: !scored ? null : stayPersonal ? taste.stayScoreFor(s, slug) : s.score, match: null, because: loved ? null : (why?.reason ?? null), against: !loved && !!why?.against, featured: false };
    })
    .sort((a, b) => (stayPersonal ? (b.score ?? 0) - (a.score ?? 0) : 0))
    // Hand-picked stays (with prices and friends) before the rest: the guide's and OpenStreetMap's names come after.
    .sort((a, b) => Number(isPicked(b)) - Number(isPicked(a)))
    .sort((a, b) => Number(b.loved) - Number(a.loved))
    .sort((a, b) => Number(first.includes(b.name)) - Number(first.includes(a.name)));
  const top = stays.find((s) => !s.loved);
  if (top) {
    top.featured = !stayPersonal || (top.score ?? 0) >= 8;
    const kind = stayKind(top.type);
    if (!top.because && personal && (taste.profile.stayTypes[kind] ?? 0) > 0.2) top.because = `Because you rate ${kind === 'B&B' ? 'B&Bs' : kind === 'Other' ? 'places like this' : `${kind.toLowerCase()}s`} highly`;
  }
  return stays;
}
