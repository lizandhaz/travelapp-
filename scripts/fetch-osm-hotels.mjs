// Downloads named hotels around each sample place from OpenStreetMap (owner, Nov 2026: "option 2"), once, and writes
// src/lib/osmHotels.ts. Run by the GitHub job .github/workflows/osm-hotels.yml (the cloud session can't reach
// OpenStreetMap), or locally with: node scripts/fetch-osm-hotels.mjs
//
// Data © OpenStreetMap contributors, under the Open Database Licence (ODbL 1.0): credited in the app (Settings and each
// hotel's page), and the hotel list this makes is shared under the same licence (the file says so).
// Polite use of the free Overpass service: one request at a time, a pause between them, retries with back-off.
import { readFileSync, writeFileSync } from 'node:fs';

const ENDPOINT = process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter';
const PER_PLACE = 120;
const PAUSE_MS = 4000;

// Each place's centre and how far its first map view reaches, from src/lib/placeMaps.ts (placeCentres).
const src = readFileSync(new URL('../src/lib/placeMaps.ts', import.meta.url), 'utf8');
const block = src.slice(src.indexOf('export const placeCentres'));
const centres = [...block.matchAll(/^\s+"?([a-z0-9-]+)"?: \{ at: \[(-?[\d.]+), (-?[\d.]+)\], span: ([\d.]+) \}/gm)].map((m) => ({ slug: m[1], lat: +m[2], lon: +m[3], span: +m[4] }));
if (centres.length < 50) throw new Error(`Only found ${centres.length} place centres`);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const latin = (s) => /[A-Za-z]/.test(s) && !/[Ͱ-ϿЀ-ӿ֐-ۿ぀-ヿ一-鿿]/.test(s);
const tidy = (s) => s.replace(/[|;\n\r]+/g, ' ').replace(/\s+/g, ' ').trim();

async function query(q) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'COVA travel app data refresh (GitHub Actions, run by hand)' },
      body: new URLSearchParams({ data: q }),
    }).catch((e) => ({ ok: false, status: 0, statusText: String(e) }));
    if (res.ok) return res.json();
    console.warn(`  try ${attempt}: ${res.status} ${res.statusText}`);
    await sleep(attempt * 15000);
  }
  throw new Error('Overpass kept failing');
}

const out = {};
for (const c of centres) {
  // Cities: a few km; islands and regions: up to 150 km.
  const radius = Math.round(Math.min(150, Math.max(3, c.span * 111 * 0.8)) * 1000);
  const q = `[out:json][timeout:120];nwr["tourism"~"^(hotel|resort|guest_house)$"]["name"](around:${radius},${c.lat},${c.lon});out center tags;`;
  console.log(`${c.slug}: ${radius / 1000} km`);
  const data = await query(q);
  const seen = new Set();
  const rows = [];
  for (const e of data.elements ?? []) {
    const t = e.tags ?? {};
    const name = tidy(t['name:en'] || (latin(t.name ?? '') ? t.name : t.int_name || ''));
    if (!name || name.length > 90 || !latin(name)) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const stars = parseInt(t.stars, 10);
    const kind = t.tourism === 'resort' ? 'r' : t.tourism === 'guest_house' ? 'g' : 'h';
    const area = tidy(t['addr:city'] || t['addr:place'] || t['addr:suburb'] || t['addr:village'] || t['addr:town'] || '');
    // Better-known places first: a star rating, a Wikidata entry, a website.
    const rank = (stars >= 1 && stars <= 5 ? stars : 0) * 2 + (t.wikidata ? 4 : 0) + (t.website || t['contact:website'] ? 1 : 0) + (kind === 'g' ? -2 : 0);
    rows.push({ name, kind, stars: stars >= 1 && stars <= 5 ? stars : '', area: latin(area) ? area : '', rank });
  }
  rows.sort((a, b) => b.rank - a.rank || a.name.localeCompare(b.name));
  out[c.slug] = rows.slice(0, PER_PLACE).map((r) => [r.name, r.kind, r.stars, r.area].join('|')).join(';');
  console.log(`  ${rows.length} found, kept ${Math.min(rows.length, PER_PLACE)}`);
  await sleep(PAUSE_MS);
}

const today = new Date().toISOString().slice(0, 10);
const body = `/**
 * Named hotels, resorts and guesthouses around each place, from OpenStreetMap (made by scripts/fetch-osm-hotels.mjs on
 * ${today}; up to ${PER_PLACE} a place, better-known ones first). Generated: don't edit by hand, run the script again.
 *
 * Data © OpenStreetMap contributors (https://www.openstreetmap.org/copyright). This list is made available under the
 * Open Database Licence 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).
 *
 * Each place: "name|kind|stars|area" joined by ";". kind: h hotel, r resort, g guesthouse. stars: 1–5 or empty.
 */
export const OSM_HOTELS: Record<string, string> = ${JSON.stringify(out, null, 2)};
`;
writeFileSync(new URL('../src/lib/osmHotels.ts', import.meta.url), body);
console.log(`Wrote ${Object.keys(out).length} places`);
