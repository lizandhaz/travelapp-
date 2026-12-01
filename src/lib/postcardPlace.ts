import { countryInfo, isCountryName } from './countryInfo';
import { countryOf, plain } from './knownPlaces';

/**
 * What a postcard says where (owner, 1 Dec 2026): the big title is the city or place ("Cape Town", "Hydra"), the small
 * spaced label under it is the country ("SOUTH AFRICA"). A trip that's only a country shows the country as the title
 * and no label, so a name never shows twice. Every postcard (feed, profiles, trips grid) uses this.
 *
 * `region` is the older free-text line under a place (sometimes the country, sometimes "Puglia, Italy"); only its last
 * part counts, and only when it's a country.
 */
export function postcardPlace({ place, country, region }: { place: string; country?: string | null; region?: string | null }): { title: string; label: string | null } {
  const title = place.trim();
  if (isCountryName(title)) return { title: countryInfo(title).name, label: null };
  const fromRegion = (region ?? '').split(',').pop()?.trim() ?? '';
  const raw = country?.trim() || (isCountryName(fromRegion) ? fromRegion : '') || countryOf({ name: title, country: '' }) || '';
  const label = raw ? countryInfo(raw).name : '';
  return { title, label: label && plain(label) !== plain(title) ? label : null };
}

/**
 * A font size for a place name in big serif type that fits in `room` points across on at most `maxLines` lines,
 * wrapping between words and never breaking one ("Santa Margherita Ligure" → two lines, a little smaller). Fraunces is
 * wide: about 0.62 of the size per letter on average, 0.74 for the widest words.
 */
export function fitTitle(name: string, room: number, max: number, min: number, maxLines = 2): number {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const lines = (size: number) => {
    const perLine = room / (size * 0.62);
    let count = 1;
    let used = 0;
    for (const w of words) {
      const need = used ? used + 1 + w.length : w.length;
      if (need <= perLine) used = need;
      else {
        count++;
        used = w.length;
      }
    }
    return count;
  };
  const longest = Math.max(1, ...words.map((w) => w.length));
  for (let size = max; size > min; size--) if (longest * size * 0.74 <= room && lines(size) <= maxLines) return size;
  return min;
}
