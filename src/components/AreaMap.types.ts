import type { Region } from '@/lib/mapView';
import { placeCentres } from '@/lib/placeMaps';
import type { MapSpot } from './MapPins';

/** What both maps take (AreaMap.tsx on phones, AreaMap.web.tsx in a browser). */
export type AreaMapProps = {
  slug: string;
  name: string;
  width: number;
  height: number;
  /** The spots to show (with real positions), numbered as in the list. */
  spots: MapSpot[];
  selected: number | null;
  /** "Where are you staying?": your stay's number, shown as "Your stay". */
  stay: number | null;
  /** A new key glides the map to spot n (or back to every spot when n is null). */
  focus?: { n: number | null; key: number };
  onPin: (n: number) => void;
  /** Tapping the map itself (not a pin): closes the card. */
  onMapPress?: () => void;
  /** How much of the bottom of the map a card covers, so a picked spot glides into the part you can see. */
  bottomInset?: number;
};

/** Where to look when a place has no spots with positions: its own centre. */
export function fallbackRegion(slug: string, width: number, height: number): Region {
  const c = placeCentres[slug];
  if (!c) return { latitude: 30, longitude: 10, latitudeDelta: 80, longitudeDelta: 80 };
  const d = c.span * 0.4;
  return { latitude: c.at[0], longitude: c.at[1], latitudeDelta: d, longitudeDelta: (d * width) / height };
}

