// Looks up every map pin (each place page's stays, restaurants and things to do) in OpenStreetMap's place search
// (Nominatim), so the place maps can show where things really are (owner, 1 Dec 2026: "I can't easily see where the
// recommended places are"). Run by the GitHub job "Look up map pins" (.github/workflows/geocode-pins.yml); the cloud
// session can't reach OpenStreetMap. One request a second, as Nominatim's usage policy asks; results are only read
// here and written to scripts/out/pin-geocodes.json for review, then applied to src/lib/placeMaps.ts by hand.
// Data © OpenStreetMap contributors, ODbL (credited in the app's Settings).
//
//   node --experimental-strip-types --no-warnings --import ./tests/register.mjs scripts/geocode-pins.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const { placeMaps, placeCentres, pinPosition } = await import('../src/lib/placeMaps.ts');
const { places } = await import('../src/lib/sample.ts');

// With EXTRA=1: only the pins in scripts/pin-queries.json, with its search words, searched close to the place.
const EXTRA = process.env.EXTRA === '1';
const extra = EXTRA && existsSync(new URL('./pin-queries.json', import.meta.url)) ? JSON.parse(readFileSync(new URL('./pin-queries.json', import.meta.url), 'utf8')).queries : null;
const OUT = new URL(EXTRA ? './out/pin-geocodes-extra.json' : './out/pin-geocodes.json', import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const km = (a, b) => {
  const r = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

async function search(q, box) {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.search = new URLSearchParams({ q, format: 'jsonv2', limit: '3', bounded: '1', viewbox: box.join(','), 'accept-language': 'en' }).toString();
  for (let tryNo = 0; tryNo < 3; tryNo++) {
    await sleep(1100 + tryNo * 3000);
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'COVA travel app data refresh (GitHub Actions, run by hand)' }, signal: AbortSignal.timeout(30000) });
      if (res.status === 429 || res.status >= 500) continue;
      if (!res.ok) return [];
      return await res.json();
    } catch {
      // try again
    }
  }
  return null;
}

/** "Il Pescatore, Porto Cervo" → also try "Il Pescatore"; "Hotel Cala di Volpe" → also "Cala di Volpe". */
function variants(name) {
  const out = [name];
  const head = name.split(',')[0].trim();
  if (head !== name) out.push(head);
  const bare = head.replace(/^(hotel|the|hôtel|albergo)\s+/i, '');
  if (bare !== head && bare.length > 3) out.push(bare);
  return out;
}

const results = [];
const started = Date.now();
for (const place of places) {
  const map = placeMaps[place.slug];
  const centre = placeCentres[place.slug];
  if (!map || !centre) continue;
  const known = map.pins.map((p) => pinPosition(place.slug, p)).filter(Boolean);
  const lats = [centre.at[0], ...known.map((p) => p[0])];
  const lons = [centre.at[1], ...known.map((p) => p[1])];
  const pad = Math.max(centre.span * 1.2, 0.15);
  // west, north, east, south: everywhere the pins are now, the place's first view, and a margin.
  const near = Math.max(centre.span * 0.7, 0.08);
  const box = (extra ? [centre.at[1] - near / Math.cos((centre.at[0] * Math.PI) / 180), centre.at[0] + near, centre.at[1] + near / Math.cos((centre.at[0] * Math.PI) / 180), centre.at[0] - near] : [Math.min(...lons) - pad, Math.max(...lats) + pad, Math.max(...lons) + pad, Math.min(...lats) - pad]).map((x) => +x.toFixed(4));
  for (const pin of map.pins) {
    if (extra && !extra[`${place.slug} ${pin.n}`]) continue;
    const old = pinPosition(place.slug, pin);
    let found = null;
    for (const q of extra ? extra[`${place.slug} ${pin.n}`] : variants(pin.name)) {
      const hits = await search(q, box);
      if (hits == null) break;
      if (hits.length) {
        const h = hits[0];
        const at = [+(+h.lat).toFixed(5), +(+h.lon).toFixed(5)];
        found = { q, at, osm: h.display_name?.slice(0, 140), type: `${h.category ?? h.class}/${h.type}`, km: old ? +km(old, at).toFixed(2) : null };
        break;
      }
    }
    results.push({ slug: place.slug, n: pin.n, name: pin.name, kind: pin.kind, source: pin.ll ? 'll' : 'drawing', old, found });
    console.log(`${place.slug} ${pin.n} ${pin.name}: ${found ? `${found.at} (${found.km} km from before) ${found.type}` : 'not found'}`);
  }
  if (!results.length) continue;
  mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ made: new Date().toISOString(), note: 'Data © OpenStreetMap contributors, ODbL', results }, null, 1));
}
const hit = results.filter((r) => r.found).length;
console.log(`Done in ${Math.round((Date.now() - started) / 60000)} min: ${hit} of ${results.length} pins found.`);
