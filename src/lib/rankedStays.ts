import { plain } from './knownPlaces';
import { isLoved } from './lovedHotels';
import { canScoreStay, staysFor, type PlaceStay } from './placeStays';
import { stayAlike, stayChain, withVariety } from './recommend';
import type { useTaste } from './taste';

export type RankedStay = PlaceStay & {
  /** You marked it as loved. */
  loved: boolean;
  /** Added by you: no page of its own yet. */
  custom: boolean;
  against: boolean;
  /** Unrounded score, for the order. */
  raw: number | null;
};

/**
 * A place's stays in the order you see them on its page and on "See all stays" (owner, 1 Dec 2026: a loved hotel should
 * clearly influence what we recommend): every stay we know (lib/placeStays.ts) plus hotels you added yourself, scored
 * for you by lib/recommend.ts (hotels you loved and their brand anywhere in the world, similar hotels, friends with
 * your taste, your kind of trip, price and who you travel with), best first with a little variety so the top isn't all
 * one brand, each with its main reason. Hotels you love come first ("♥ You loved this"); `first` (names from a topic
 * search) go to the very top; stays we can't score (most of OpenStreetMap's) come last. "We think you'd like it" goes
 * to the best one you haven't loved yet, when it's 8 or more for you.
 */
export function rankStays(taste: ReturnType<typeof useTaste>, slug: string, first: string[] = []): RankedStay[] {
  const personal = taste.profile.evidence > 0 || taste.knowsHotels;
  const lovedHere = taste.lovedHotels.filter((h) => h.slug === slug);
  const known = staysFor(slug);
  const yours: PlaceStay[] = lovedHere
    .filter((h) => !known.some((s) => plain(s.name) === plain(h.name)))
    .map((h) => ({ name: h.name, type: 'Hotel', match: null, featured: false, sub: 'Added by you', because: null, score: null, photo: null, source: 'guide' as const }));
  const scored: RankedStay[] = [...yours, ...known].map((s) => {
    const loved = isLoved(lovedHere, s.name);
    const v0 = taste.stayVerdict(s, slug);
    const v = canScoreStay(s) || v0.personal ? v0 : null;
    return { ...s, loved, custom: yours.includes(s), score: v?.score ?? null, raw: v?.raw ?? null, match: null, because: loved ? null : (v?.reason ?? null), against: !loved && !!v?.against, featured: false };
  });
  const byValue = (s: RankedStay) => (s.raw ?? -1) + (s.loved ? 100 : 0) + (first.includes(s.name) ? 1000 : 0);
  const withScore = scored.filter((s) => s.raw != null || s.loved || first.includes(s.name));
  const without = scored.filter((s) => !withScore.includes(s));
  const stays = [...withVariety(withScore, byValue, (a, b) => stayAlike(a, b), stayChain), ...without];
  // "We think you'd like it" is for somewhere new: never a hotel you loved or stayed at.
  const top = stays.find((s) => !s.loved && !s.against && s.because !== 'You loved it');
  if (top) top.featured = !personal || (top.score ?? 0) >= 8;
  return stays;
}
