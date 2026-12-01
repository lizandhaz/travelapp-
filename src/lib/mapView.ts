/**
 * The maths behind a place's map (owner, 1 Dec 2026: "I can't easily see where the recommended places are"): where a
 * spot sits on screen, a starting view that fits every spot with comfortable room, grouping spots that would sit on top
 * of each other into a numbered cluster, and where names can go without covering anything. Pure, so the same rules
 * drive Apple Maps on the phone and the web stand-in (components/AreaMap*.tsx), and tests/mapView.test.mjs checks them.
 */

/** Latitude, longitude. */
export type LatLng = [number, number];
/** What a map is looking at, as react-native-maps describes it: the centre of the screen and how much it spans. */
export type Region = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
export type Padding = { top: number; right: number; bottom: number; left: number };

const RAD = Math.PI / 180;
/** Web Mercator's height for a latitude (the projection Apple and Google Maps draw in). */
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, lat)) * RAD) / 2));
const unmerc = (y: number) => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / RAD;
/** The top and bottom of a region in Mercator units (react-native-maps: the region's latitude is halfway down). */
const mercEdges = (r: Region): [number, number] => [merc(r.latitude + r.latitudeDelta / 2), merc(r.latitude - r.latitudeDelta / 2)];
/** A region from its Mercator top and bottom and its longitudes. */
function fromEdges(top: number, bottom: number, longitude: number, longitudeDelta: number): Region {
  const [n, s] = [unmerc(top), unmerc(bottom)];
  return { latitude: (n + s) / 2, longitude, latitudeDelta: n - s, longitudeDelta };
}

/** Where a spot sits on a map of this size showing this region, in points from the top left. */
export function toScreen(pos: LatLng, r: Region, width: number, height: number): [number, number] {
  const [top, bottom] = mercEdges(r);
  const x = ((pos[1] - (r.longitude - r.longitudeDelta / 2)) / r.longitudeDelta) * width;
  const y = ((top - merc(pos[0])) / (top - bottom)) * height;
  return [x, y];
}

/** The same zoom, moved so `pos` sits at screen point (x, y): used to glide to a spot above the card. */
export function placeAt(pos: LatLng, r: Region, width: number, height: number, x: number, y: number): Region {
  const [top, bottom] = mercEdges(r);
  const span = top - bottom;
  const newTop = merc(pos[0]) + (y / height) * span;
  return fromEdges(newTop, newTop - span, pos[1] - (x / width - 0.5) * r.longitudeDelta, r.longitudeDelta);
}

/** Zoom in (k < 1) or out (k > 1) around the middle of the map. */
export function scaleRegion(r: Region, k: number): Region {
  const [top, bottom] = mercEdges(r);
  const mid = (top + bottom) / 2;
  const half = ((top - bottom) / 2) * k;
  return fromEdges(mid + half, mid - half, r.longitude, r.longitudeDelta * k);
}

/**
 * A view that shows every spot inside the map, `pad` points in from each edge (so pins and their names are never cut
 * off), as zoomed in as that allows. One spot (or spots on top of each other) gets `minSpan` degrees across, enough to
 * see the streets or coast around it. No spots: the fallback.
 */
export function fitRegion(points: LatLng[], width: number, height: number, pad: Padding, minSpan: number, fallback: Region): Region {
  if (!points.length) return fallback;
  const xs = points.map((p) => p[1] * RAD);
  const ys = points.map((p) => merc(p[0]));
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const innerW = Math.max(40, width - pad.left - pad.right);
  const innerH = Math.max(40, height - pad.top - pad.bottom);
  // Units per point: whichever of width or height needs more room, and never closer than minSpan across.
  const unit = Math.max((maxX - minX) / innerW, (maxY - minY) / innerH, (minSpan * RAD) / innerW);
  // The spots' middle goes to the middle of the padded box, not of the whole map.
  const cx = (minX + maxX) / 2 - ((pad.left - pad.right) / 2) * unit;
  const cy = (minY + maxY) / 2 + ((pad.top - pad.bottom) / 2) * unit;
  return fromEdges(cy + (height / 2) * unit, cy - (height / 2) * unit, cx / RAD, (unit * width) / RAD);
}

/** How far apart two spots are on the ground, in kilometres. */
export function kmBetween(a: LatLng, b: LatLng): number {
  const h = Math.sin(((b[0] - a[0]) * RAD) / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(((b[1] - a[1]) * RAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** A pin's footprint on screen: pins closer than this in both directions would overlap. */
export const PIN_W = 52;
export const PIN_H = 38;

export type Spot = { n: number; pos: LatLng };
/** One pin, or several spots too close to tell apart at this zoom (shown as one circle with a count). */
export type Cluster<T extends Spot> = { members: T[]; pos: LatLng; at: [number, number] };

/**
 * Groups spots whose pins would overlap at this zoom (owner, 1 Dec 2026: "when pins are close together, group them into
 * a cluster showing the count, which splits apart when you zoom in"). The lowest numbers (your best picks) lead; each
 * spot joins the first group it would overlap. A group sits at the middle of its spots.
 */
export function clusterSpots<T extends Spot>(spots: T[], r: Region, width: number, height: number): Cluster<T>[] {
  const groups: { lead: [number, number]; members: T[] }[] = [];
  for (const s of [...spots].sort((a, b) => a.n - b.n)) {
    const at = toScreen(s.pos, r, width, height);
    const g = groups.find((x) => Math.abs(x.lead[0] - at[0]) < PIN_W && Math.abs(x.lead[1] - at[1]) < PIN_H);
    if (g) g.members.push(s);
    else groups.push({ lead: at, members: [s] });
  }
  return groups.map(({ members }) => {
    const pos: LatLng = [members.reduce((t, m) => t + m.pos[0], 0) / members.length, members.reduce((t, m) => t + m.pos[1], 0) / members.length];
    return { members, pos, at: toScreen(pos, r, width, height) };
  });
}

/** Spots this close together (about 40 metres) can't be told apart at any zoom: tapping their group lists them. */
export function sameSpot(members: Spot[]): boolean {
  return members.every((m) => kmBetween(m.pos, members[0].pos) < 0.04);
}

/**
 * Where to glide to show one spot: at screen point (x, y) (above the card), zooming in step by step until it's no longer
 * part of a cluster (or the spots really are on the same spot), and never further out than now.
 */
export function regionForSpot<T extends Spot>(spot: T, spots: T[], r: Region, width: number, height: number, x: number, y: number): Region {
  let reg = placeAt(spot.pos, r, width, height, x, y);
  for (let i = 0; i < 14; i++) {
    const c = clusterSpots(spots, reg, width, height).find((g) => g.members.includes(spot));
    if (!c || c.members.length < 2 || sameSpot(c.members)) break;
    reg = placeAt(spot.pos, scaleRegion(reg, 0.55), width, height, x, y);
  }
  return reg;
}

/** True when the map has moved or zoomed noticeably away from `home` (then "Show all" appears). */
export function movedFrom(r: Region, home: Region): boolean {
  return Math.abs(r.longitudeDelta / home.longitudeDelta - 1) > 0.08 || Math.abs(r.longitude - home.longitude) > home.longitudeDelta * 0.08 || Math.abs(r.latitude - home.latitude) > home.latitudeDelta * 0.08;
}

export type LabelBox = { x: number; y: number; w: number; h: number };
const overlaps = (a: LabelBox, b: LabelBox) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Roughly how wide a name is in the 11-point label font. */
export const labelWidth = (name: string) => Math.min(160, Math.round(name.length * 6.6 + 20));
export const LABEL_H = 20;

/**
 * Where each pin's name can go without covering another pin, name or the map's edge (owner, Nov 2026: names on the map;
 * 1 Dec: but readable): under the pin, else to its right, else its left; the picked spot, then best picks, first.
 * Pins with no name (clusters) only take up room. A name that fits nowhere
 * is left off (tap the pin for it). Pins are anchored at their bottom tip, `at`.
 */
export function placeLabels(pins: { n: number; name: string | null; at: [number, number] }[], width: number, height: number, first: number | null = null, inset = 4): Map<number, LabelBox> {
  const pinBox = (at: [number, number]): LabelBox => ({ x: at[0] - PIN_W / 2 + 4, y: at[1] - PIN_H + 2, w: PIN_W - 8, h: PIN_H - 4 });
  const taken: LabelBox[] = pins.map((p) => pinBox(p.at));
  const out = new Map<number, LabelBox>();
  const order = (n: number) => (n === first ? -1 : n);
  for (const p of [...pins].sort((a, b) => order(a.n) - order(b.n))) {
    if (p.name == null) continue;
    const w = labelWidth(p.name);
    const tries: LabelBox[] = [
      { x: p.at[0] - w / 2, y: p.at[1] + 3, w, h: LABEL_H },
      { x: p.at[0] + PIN_W / 2 - 2, y: p.at[1] - PIN_H / 2 - LABEL_H / 2, w, h: LABEL_H },
      { x: p.at[0] - PIN_W / 2 + 2 - w, y: p.at[1] - PIN_H / 2 - LABEL_H / 2, w, h: LABEL_H },
    ];
    const fit = tries.find((b) => b.x >= inset && b.y >= inset && b.x + b.w <= width - inset && b.y + b.h <= height - inset && !taken.some((t) => overlaps(t, b)));
    if (fit) {
      taken.push(fit);
      out.set(p.n, fit);
    }
  }
  return out;
}
