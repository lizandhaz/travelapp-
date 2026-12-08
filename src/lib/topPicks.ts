import { diversify, likeness, mainKind, rankValue, type PlaceResult } from './match';
import type { PhotoName } from './photos';
import { featuresForSlug } from './placeFeatures';
import { REC } from './recWeights';
import { places, rows } from './sample';
import { useTaste } from './taste';

/**
 * "Top picks for you" (owner, 8 Dec 2026: on Explore, with one of them on Home and the row on Home for someone who
 * follows nobody yet): your best matches that are new to you (not been, not saved), at most two from one country and
 * three of one kind of holiday, shown highest score first. Before we know your taste, the prototype's picks ("Popular
 * picks"), best rated first.
 */
export type TopPick = { slug: string; name: string; sub: string; photo: PhotoName | null; r: PlaceResult | null };

export function useTopPicks(): { personal: boolean; picks: TopPick[] } {
  const t = useTaste();
  const personal = t.profile.evidence > 0;
  if (!personal) {
    const picks = rows.picked
      .filter((p) => !!p.photo)
      .map((p) => ({ slug: p.slug, name: p.name, sub: p.sub, photo: p.photo ?? null, r: t.forSlug(p.slug) }))
      .sort((a, b) => (b.r?.score ?? 0) - (a.r?.score ?? 0));
    return { personal, picks };
  }
  const picks = diversify(
    places
      .filter((p) => p.score != null && !t.forSlug(p.slug)?.yours && !t.isSaved(p.slug))
      .map((p) => ({ slug: p.slug, name: p.name, sub: p.region, photo: p.photo, r: t.forSlug(p.slug)!, f: featuresForSlug(p.slug)! })),
    8,
    (x) => rankValue(x.r),
    // Not eight of the same: a little less for each pick very like one already chosen (owner, Nov 2026), and at most
    // two from one country and three of one kind of holiday (owner, 4 Dec 2026; lib/recWeights.ts).
    (x, y) => likeness(x.f, y.f),
    0.3,
    [
      { key: (x) => x.sub.split(', ').pop() ?? null, max: REC.variety.perCountry },
      { key: (x) => mainKind(x.f), max: REC.variety.perKind },
    ],
  )
    // Shown highest score first (owner, Nov 2026); the best matches above are the ones chosen.
    .sort((a, b) => b.r.score - a.r.score)
    .map(({ slug, name, sub, photo, r }) => ({ slug, name, sub, photo, r }));
  return { personal, picks };
}

/** The one pick on Home: the best that has a photo (owner: "a single destination with photo"), else the best. */
export const homePick = (picks: TopPick[]): TopPick | null => picks.find((p) => !!p.photo) ?? picks[0] ?? null;
