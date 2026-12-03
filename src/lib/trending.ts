import { monthVerdicts } from './bestTime';
import { diversify, likeness } from './match';
import type { PhotoName } from './photos';
import { featuresForSlug } from './placeFeatures';
import { placeDetails } from './placeDetails';
import { slugForPlaceName } from './placeStays';
import { getPlace, places } from './sample';

/**
 * "Trending this month" on Explore (owner, 3 Dec 2026). Pure, so tests/trending.test.mjs checks it.
 *
 * Real activity: the database's trending_counts() (supabase/migrations/20261211120000_trending.sql) adds up, once a
 * day, how many DIFFERENT people posted a trip to each place, added it to Want to go or another board, or looked at
 * its page, in the last 30 days and the 30 before. Counting people, not actions, means one person can't push a place
 * up. Places with fewer than 3 people are left out there.
 *
 * Here: each place's score = trips × 3 + Want to go × 2 + boards × 2 + page views × 0.5 (posts and saves count more
 * than looking), then lifted for places rising against the previous 30 days and lowered for places that are falling,
 * so a place taking off can beat one that's always popular. The reason is the truest one ("Rising fast", "8 trips
 * posted", "12 people saved it").
 *
 * SEASONAL FALLBACK (honest label, owner asked for it): while the app has fewer than MIN_ACTIVE_PEOPLE people active
 * in the last 30 days, the list is places at their best this month instead (best months from each place's page,
 * then its rating and warmth, with variety), and any real trending places fill the top before them. Once there are
 * enough people, real activity takes over by itself; change MIN_ACTIVE_PEOPLE to switch sooner or later.
 */

/** How many people need to have been active in the last 30 days before real trending replaces the seasonal list. */
export const MIN_ACTIVE_PEOPLE = 30;
/** How many places the list shows. */
export const TRENDING_SIZE = 10;
/** Weights in one place: posts and saves count more than views. */
export const TREND = { trip: 3, want: 2, board: 2, view: 0.5, risingAt: 1.8, risingMin: 4, minScore: 2, compareFrom: 0.25 };

/** One place's counts from trending_counts(): different people, this period and the previous one. */
export type PlaceCounts = { kind: 'name' | 'slug'; key: string; trips: number; wants: number; boards: number; views: number; p_trips: number; p_wants: number; p_boards: number; p_views: number };
export type TrendingCounts = { day: string; active_people: number; places: PlaceCounts[] };
export type TrendingItem = {
  slug: string;
  name: string;
  country: string;
  photo: PhotoName | null;
  rank: number;
  reason: string;
  /** Moved up since last week (or new to the list): the small up arrow. */
  up: boolean;
  /** Where it came from: real activity, or the seasonal fallback. */
  source: 'activity' | 'seasonal';
};

const countryOf = (slug: string) => getPlace(slug)?.region.split(', ').pop() ?? '';
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Activity counts merged per place page (a trip's place name becomes its page, "Chania" → Crete). */
function perPlace(counts: TrendingCounts): Map<string, Omit<PlaceCounts, 'kind' | 'key'>> {
  const out = new Map<string, Omit<PlaceCounts, 'kind' | 'key'>>();
  for (const p of counts.places) {
    const slug = p.kind === 'slug' ? p.key : slugForPlaceName(p.key);
    if (!slug || !getPlace(slug)) continue;
    const had = out.get(slug) ?? { trips: 0, wants: 0, boards: 0, views: 0, p_trips: 0, p_wants: 0, p_boards: 0, p_views: 0 };
    // The same people may show under a place's name and its page, so keep the larger of each, never add them up.
    out.set(slug, {
      trips: Math.max(had.trips, p.trips),
      wants: Math.max(had.wants, p.wants),
      boards: Math.max(had.boards, p.boards),
      views: Math.max(had.views, p.views),
      p_trips: Math.max(had.p_trips, p.p_trips),
      p_wants: Math.max(had.p_wants, p.p_wants),
      p_boards: Math.max(had.p_boards, p.p_boards),
      p_views: Math.max(had.p_views, p.p_views),
    });
  }
  return out;
}

/** Places ranked by real activity, best first, with a score and the reason. */
export function rankByActivity(counts: TrendingCounts | null): { slug: string; score: number; reason: string; rising: boolean }[] {
  if (!counts) return [];
  const merged = [...perPlace(counts)].map(([slug, c]) => ({
    slug,
    c,
    now: c.trips * TREND.trip + c.wants * TREND.want + c.boards * TREND.board + c.views * TREND.view,
    before: c.p_trips * TREND.trip + c.p_wants * TREND.want + c.p_boards * TREND.board + c.p_views * TREND.view,
  }));
  // Comparing with the previous 30 days only means something once that period had real activity too (at launch,
  // everything would look "rising").
  const compare = merged.reduce((t, r) => t + r.before, 0) >= merged.reduce((t, r) => t + r.now, 0) * TREND.compareFrom;
  const rows = merged.map(({ slug, c, now, before }) => {
    // Rising or falling against the previous 30 days: twice as busy lifts it by half, half as busy lowers it by half.
    const growth = compare ? (now + 2) / (before + 2) : 1;
    const score = now * Math.max(0.5, Math.min(2, 1 + 0.5 * Math.log2(growth)));
    const rising = growth >= TREND.risingAt && now >= TREND.risingMin;
    // Saved = the larger of Want to go and other boards (the same person may do both, so never add them up).
    const saved = Math.max(c.wants, c.boards);
    const reason = rising
      ? 'Rising fast'
      : c.trips >= 3 && c.trips * TREND.trip >= saved * TREND.want
        ? `${plural(c.trips, 'trip')} posted`
        : saved >= 3
          ? `${plural(saved, 'person', 'people')} saved it`
          : c.trips > 0
            ? `${plural(c.trips, 'trip')} posted`
            : c.views > 0
              ? `${plural(c.views, 'person', 'people')} looked at it`
              : 'Popular this month';
    return { slug, score, reason, rising };
  });
  return rows.filter((r) => r.score >= TREND.minScore).sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
}

/** Places at their best this month (with a photo), rated and warm first, not ten of the same kind. */
export function seasonalPicks(month: number, n = TRENDING_SIZE): { slug: string; reason: string }[] {
  const pool = places
    .filter((p) => p.photo && placeDetails[p.slug])
    .map((p) => {
      const d = placeDetails[p.slug]!;
      const verdict = monthVerdicts({ temps: d.temps ?? null, bestMonths: d.bestMonths, crowds: d.crowds ?? null })[month];
      const temp = d.temps?.[month] ?? null;
      const value = (verdict === 'best' ? 2 : verdict === 'good' ? 1.2 : 0) + (p.score ?? 7.5) / 5 + (temp != null ? Math.min(temp, 28) / 40 : 0);
      return { slug: p.slug, verdict, temp, value, f: featuresForSlug(p.slug) };
    })
    .filter((x) => x.verdict !== 'off');
  return diversify(pool, n, (x) => x.value, (a, b) => (a.f && b.f ? likeness(a.f, b.f) : 0)).map((x) => ({
    slug: x.slug,
    // The title already says the month, so the reason doesn't repeat it.
    reason: x.temp != null && x.temp >= 22 ? `${x.temp}° and at its best` : 'At its best now',
  }));
}

/**
 * The list Explore shows: real activity once enough people use the app, the seasonal picks until then (real trending
 * places first, topped up with seasonal ones). `weekAgo` (the counts from 7 days before) gives the up arrows.
 */
export function trendingList(today: TrendingCounts | null, weekAgo: TrendingCounts | null, month: number): { items: TrendingItem[]; source: 'activity' | 'seasonal' } {
  const enough = (today?.active_people ?? 0) >= MIN_ACTIVE_PEOPLE;
  const live = rankByActivity(today);
  const before = new Map(rankByActivity(weekAgo).map((r, i) => [r.slug, i + 1]));
  const chosen: { slug: string; reason: string; source: 'activity' | 'seasonal'; up: boolean }[] = [];
  // Explore's trending row is photo cards, so places without a photo are left out (like the seasonal picks).
  for (const r of live.filter((x) => getPlace(x.slug)?.photo).slice(0, TRENDING_SIZE)) chosen.push({ slug: r.slug, reason: r.reason, source: 'activity', up: false });
  if (!enough || chosen.length < TRENDING_SIZE) {
    for (const s of seasonalPicks(month, TRENDING_SIZE * 2)) {
      if (chosen.length >= TRENDING_SIZE) break;
      if (!chosen.some((c) => c.slug === s.slug)) chosen.push({ ...s, source: 'seasonal', up: false });
    }
  }
  const items = chosen.map((c, i) => {
    const p = getPlace(c.slug)!;
    const was = before.get(c.slug);
    // The arrow only for real movement: higher than a week ago, or new to the top ten when last week had a full ten.
    const up = c.source === 'activity' && (was != null ? was > i + 1 : before.size >= TRENDING_SIZE);
    // The country, unless it's the place's own name ("South Africa").
    const country = countryOf(c.slug);
    return { slug: c.slug, name: p.name, country: country.toLowerCase() === p.name.toLowerCase() ? '' : country, photo: p.photo, rank: i + 1, reason: c.reason, up, source: c.source };
  });
  return { items, source: enough ? 'activity' : 'seasonal' };
}
