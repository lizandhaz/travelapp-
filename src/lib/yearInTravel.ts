import { countryInfo } from './countryInfo';
import { countryOf } from './knownPlaces';
import { formatScore } from './score';
import type { Trip } from './trips';

/**
 * "Your 2026 in postcards" (owner, 8 Dec 2026, after Beli's "Your 2026 Plated"): a year of your trips in a few numbers,
 * shown on Home in December and January only, and as a page you can share. Pure, so it's tested (tests/yearInTravel).
 */

/** The year Home's banner looks back on: this year in December, last year in January, otherwise none. */
export function yearToShow(now: Date): number | null {
  const m = now.getMonth();
  if (m === 11) return now.getFullYear();
  if (m === 0) return now.getFullYear() - 1;
  return null;
}

export type YearSummary = {
  year: number;
  trips: Trip[];
  /** Countries that year, in the order you first went (tidy names, with flags). */
  countries: { name: string; flag: string }[];
  /** Countries you'd never been to before that year. */
  newCountries: string[];
  /** Places (main places and extra stops), once each. */
  places: string[];
  /** Nights away, where you said how long. */
  nights: number;
  /** Your best-rated trip that year (the newest on a tie). */
  top: Trip | null;
  /** Months you were away ("YYYY-MM"), in order. */
  months: string[];
};

const countryKey = (stop: Trip['stops'][number]) => {
  const raw = countryOf(stop);
  return raw.trim() ? countryInfo(raw) : null;
};

/** Everything the banner and the page show for one year; `all` is every trip you have (for "new countries"). */
export function yearSummary(all: Trip[], year: number): YearSummary {
  const inYear = all.filter((t) => t.month.startsWith(`${year}-`)).sort((a, b) => a.month.localeCompare(b.month) || a.createdAt.localeCompare(b.createdAt));
  const countries: YearSummary['countries'] = [];
  const places: string[] = [];
  let nights = 0;
  for (const t of inYear) {
    for (const s of t.stops) {
      const c = countryKey(s);
      if (c && !countries.some((x) => x.name === c.name)) countries.push({ name: c.name, flag: c.flag });
      const name = s.name.trim();
      if (name && !places.some((p) => p.toLowerCase() === name.toLowerCase()) && name.toLowerCase() !== c?.name.toLowerCase()) places.push(name);
      nights += s.nights ?? 0;
    }
  }
  // Been before? Any earlier trip with a stop in that country.
  const before = new Set<string>();
  for (const t of all) if (t.month < `${year}-01`) for (const s of t.stops) {
    const c = countryKey(s);
    if (c) before.add(c.name);
  }
  const top = inYear.reduce<Trip | null>((best, t) => (!best || t.score > best.score || (t.score === best.score && t.month >= best.month) ? t : best), null);
  return {
    year,
    trips: inYear,
    countries,
    newCountries: countries.map((c) => c.name).filter((n) => !before.has(n)),
    places,
    nights,
    top,
    months: [...new Set(inYear.map((t) => t.month))],
  };
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The banner's line: "You visited 8 countries" (or one place, when it was one country you know well). */
export function bannerLine(s: YearSummary): string {
  if (s.countries.length > 1) return `You visited ${plural(s.countries.length, 'country', 'countries')}`;
  if (s.places.length > 1) return `You visited ${plural(s.places.length, 'place')}`;
  return `${plural(s.trips.length, 'trip')} to remember`;
}

/** Plain text to share ("My 2026 in postcards…"). Never a location beyond place names, and no link. */
export function yearShareText(s: YearSummary, appName: string): string {
  const lines = [`My ${s.year} in postcards`, `${plural(s.trips.length, 'trip')} · ${plural(s.countries.length, 'country', 'countries')}${s.nights ? ` · ${plural(s.nights, 'night')} away` : ''}`];
  if (s.newCountries.length) lines.push(`New to me: ${s.newCountries.join(', ')}`);
  if (s.top) lines.push(`Top trip: ${s.top.stops[0]?.name ?? 'Somewhere'} ${formatScore(s.top.score)}`);
  if (s.countries.length) lines.push(s.countries.map((c) => c.flag).join(' '));
  lines.push(`Shared from ${appName}`);
  return lines.join('\n');
}
