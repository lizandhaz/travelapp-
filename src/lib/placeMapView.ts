import { isCountryName } from './countryInfo';
import { positionOf, toMap } from './geo';
import { plain, WORLD_PLACES } from './knownPlaces';
import { WORLD_VIEWBOX } from './worldMap';

/**
 * What part of the world map to show behind a trip without a photo (owner, 4 Dec 2026: "replace the pink header with a
 * map… zoomed in to the trip's destination with a pin on it. For a country-only trip, zoom to show the whole country").
 * Pure, so tests/placeMapView.test.mjs checks it. Used by components/PlaceMap.tsx (the trip page's header and every
 * postcard front without a photo).
 *
 * Map units are the travel map's (360 × 158 for the world, lib/worldMap.ts). The pin sits in the upper part of the view,
 * because the place's name and a soft fade sit along the bottom.
 */
export type MapView = { x: number; y: number; w: number; h: number };

/** How wide a town or city's view is, in map units (about 28° of longitude: the region around it). */
const CITY_WIDTH = 28;
/** Where the pin sits from the top of the view (0–1). */
const PIN_FROM_TOP = 0.4;
/** The part of the view a whole country fits into, from the top (the bottom has the name). */
const COUNTRY_SAFE = 0.72;

/**
 * Big countries by hand (south, west, north, east): their towns over 100,000 people sit in one corner (Canada's along
 * the US border), so the towns alone wouldn't show the whole country. The USA is its 48 mainland states.
 */
const EXTENTS: Record<string, [number, number, number, number]> = {
  canada: [42, -140, 70, -53],
  usa: [25, -125, 49, -67],
  russia: [42, 28, 72, 178],
  australia: [-44, 113, -10, 154],
  brazil: [-34, -74, 5, -35],
  china: [18, 74, 53, 134],
  india: [8, 68, 35, 97],
  argentina: [-55, -73, -22, -54],
  mexico: [14, -117, 32, -87],
  indonesia: [-11, 95, 6, 141],
  greenland: [60, -73, 83, -12],
  kazakhstan: [41, 47, 55, 87],
  chile: [-55, -76, -18, -67],
  norway: [58, 5, 71, 31],
  sweden: [55, 11, 69, 24],
  finland: [60, 21, 70, 31],
  japan: [31, 129, 45, 146],
  'new zealand': [-47, 166, -34, 179],
  'south africa': [-35, 16, -22, 33],
  egypt: [22, 25, 32, 35],
  peru: [-18, -81, 0, -69],
  'united kingdom': [50, -8, 59, 2],
  italy: [37, 7, 47, 18.5],
  spain: [36, -9.5, 43.8, 3.3],
  france: [42.3, -4.8, 51.1, 8.2],
  greece: [35, 20, 41.7, 28],
  croatia: [42.4, 13.5, 46.5, 19.4],
  portugal: [37, -9.5, 42.1, -6.2],
  vietnam: [8.5, 102, 23.4, 109.5],
  thailand: [5.6, 97.3, 20.5, 105.6],
};
const ALIASES: Record<string, string> = {
  'united states': 'usa',
  us: 'usa',
  america: 'usa',
  'united states of america': 'usa',
  uk: 'united kingdom',
  'great britain': 'united kingdom',
  britain: 'united kingdom',
  uae: 'united arab emirates',
};
const UK_PARTS = new Set(['england', 'scotland', 'wales', 'northern ireland']);

/** A country's rough extent (south, west, north, east), or null for a country we know nothing about. */
export function countryExtent(country: string): [number, number, number, number] | null {
  const key0 = plain(country).replace(/^the /, '');
  const key = ALIASES[key0] ?? key0;
  if (EXTENTS[key]) return EXTENTS[key];
  // Otherwise from its towns, leaving out far-flung ones (the middle 90%).
  const towns = WORLD_PLACES.filter((p) => {
    const c = plain(p.country);
    return c === key || (key === 'united kingdom' && UK_PARTS.has(c));
  });
  if (!towns.length) return null;
  const lats = towns.map((t) => t.lat).sort((a, b) => a - b);
  const lons = towns.map((t) => t.lon).sort((a, b) => a - b);
  const cut = (xs: number[], q: number) => xs[Math.min(xs.length - 1, Math.max(0, Math.round((xs.length - 1) * q)))];
  const q = towns.length >= 10 ? 0.05 : 0;
  return [cut(lats, q), cut(lons, q), cut(lats, 1 - q), cut(lons, 1 - q)];
}

/** Keeps a view inside the world, side to side (above and below, the sea simply carries on). */
function clamp(v: MapView): MapView {
  const x = Math.min(Math.max(v.x, 0), Math.max(0, WORLD_VIEWBOX.width - v.w));
  return { ...v, x };
}

/** The view for a place (`aspect` = width / height on screen), with its pin, or the whole world when we can't place it. */
export function placeMapView({ place, country }: { place: string; country?: string | null }, aspect: number): { view: MapView; pin: { x: number; y: number } | null; whole: boolean } {
  const name = place.trim();
  if (isCountryName(name)) {
    const ext = countryExtent(name);
    const centre = positionOf({ name, country: name });
    if (ext) {
      // Every corner and edge middle on the map (the projection curves, so corners alone aren't enough).
      const [s, w, n, e] = ext;
      const pts = [s, (s + n) / 2, n].flatMap((lat) => [w, (w + e) / 2, e].map((lon) => toMap([lat, lon])));
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      const bw = Math.max(...xs) - Math.min(...xs);
      const bh = Math.max(...ys) - Math.min(...ys);
      // Fit the country, with a margin, into the top part of the view; never closer than a small country needs.
      let vw = Math.max(bw * 1.3, 9);
      let vh = vw / aspect;
      const need = (bh * 1.25) / COUNTRY_SAFE;
      if (vh < need) {
        vh = need;
        vw = vh * aspect;
      }
      const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
      const top = Math.min(...ys) - (vh * COUNTRY_SAFE - bh) / 2;
      const pin = centre ? toMap(centre) : { x: cx, y: top + (vh * COUNTRY_SAFE) / 2 };
      return { view: clamp({ x: cx - vw / 2, y: top, w: vw, h: vh }), pin, whole: true };
    }
  }
  const pos = positionOf({ name, country: country ?? '' });
  if (!pos) {
    const w = WORLD_VIEWBOX.width;
    const h = w / aspect;
    return { view: { x: 0, y: (WORLD_VIEWBOX.height - h) / 2, w, h }, pin: null, whole: false };
  }
  const pin = toMap(pos);
  const w = CITY_WIDTH;
  const h = w / aspect;
  return { view: clamp({ x: pin.x - w / 2, y: pin.y - h * PIN_FROM_TOP, w, h }), pin, whole: false };
}
