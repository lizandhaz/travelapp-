// Downloads named hotels around each sample place from OpenStreetMap (owner, Nov 2026: "option 2"), once, and writes
// src/lib/osmHotels.ts. Run by the GitHub job .github/workflows/osm-hotels.yml (the cloud session can't reach
// OpenStreetMap), or locally with: node scripts/fetch-osm-hotels.mjs
//
// Data © OpenStreetMap contributors, under the Open Database Licence (ODbL 1.0): credited in the app (Settings and each
// hotel's page), and the hotel list this makes is shared under the same licence (the file says so).
// Polite use of the free Overpass service: one request at a time, a pause between them, retries with back-off.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// The main free Overpass service, then a public mirror when it's busy (both free to use for occasional queries like this).
const ENDPOINTS = process.env.OVERPASS_URL ? [process.env.OVERPASS_URL] : ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const PER_PLACE = 120;
const PAUSE_MS = 4000;
// Work in sittings (owner's run of 28 Nov 2026 used its whole three hours and saved nothing): after this many minutes
// the script saves what it has and stops; run again and it carries on with the places still missing.
const BUDGET_MS = (Number(process.env.OSM_BUDGET_MIN) || 40) * 60000;
const started = Date.now();
const timeUp = () => Date.now() - started > BUDGET_MS;
const OUT = new URL('../src/lib/osmHotels.ts', import.meta.url);

// Each place's centre and how far its first map view reaches, from src/lib/placeMaps.ts (placeCentres).
const src = readFileSync(new URL('../src/lib/placeMaps.ts', import.meta.url), 'utf8');
const block = src.slice(src.indexOf('export const placeCentres'));
const centres = [...block.matchAll(/^\s+"?([a-z0-9-]+)"?: \{ at: \[(-?[\d.]+), (-?[\d.]+)\], span: ([\d.]+) \}/gm)].map((m) => ({ slug: m[1], lat: +m[2], lon: +m[3], span: +m[4] }));
if (centres.length < 50) throw new Error(`Only found ${centres.length} place centres`);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const latin = (s) => /[A-Za-z]/.test(s) && !/[Ͱ-ϿЀ-ӿ֐-ۿ぀-ヿ一-鿿]/.test(s);
const tidy = (s) => s.replace(/[|;\n\r]+/g, ' ').replace(/\s+/g, ' ').trim();

// Returns null after four failed tries, so one busy moment skips a place instead of losing every place before it.
async function query(q) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const endpoint = ENDPOINTS[(attempt - 1) % ENDPOINTS.length];
    const res = await fetch(endpoint, {
      // A service that never answers mustn't hold the whole run up.
      signal: AbortSignal.timeout(150000),
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'COVA travel app data refresh (GitHub Actions, run by hand)' },
      body: new URLSearchParams({ data: q }),
    }).catch((e) => ({ ok: false, status: 0, statusText: String(e) }));
    if (res.ok) {
      const json = await res.json().catch(() => null);
      if (json && !json.remark?.includes('runtime error')) return json;
    }
    console.warn(`  try ${attempt} (${new URL(endpoint).host}): ${res.status} ${res.statusText}`);
    await sleep(attempt * 10000);
  }
  return null;
}

// Carry on from an earlier sitting: places already in the file are kept and not asked for again.
const out = {};
if (existsSync(OUT)) {
  const m = readFileSync(OUT, 'utf8').match(/OSM_HOTELS: Record<string, string> = (\{[\s\S]*\});/);
  if (m) Object.assign(out, JSON.parse(m[1]));
  console.log(`Carrying on: ${Object.keys(out).length} places already saved`);
}
const skipped = [];
// Places that failed get a second go at the end, after a rest.
async function fetchPlace(c) {
  // Cities: a few km; islands and regions: up to 150 km.
  const radius = Math.round(Math.min(150, Math.max(3, c.span * 111 * 0.8)) * 1000);
  const q = `[out:json][timeout:120];nwr["tourism"~"^(hotel|resort|guest_house)$"]["name"](around:${radius},${c.lat},${c.lon});out center tags;`;
  console.log(`${c.slug}: ${radius / 1000} km`);
  const data = await query(q);
  if (!data) {
    console.warn(`  skipped for now`);
    return false;
  }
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
  return true;
}

for (const c of centres) {
  if (c.slug in out) continue;
  if (timeUp()) break;
  if (!(await fetchPlace(c))) skipped.push(c);
  await sleep(PAUSE_MS);
}
// Places that failed get a second go, after a rest, if there's time.
if (skipped.length && !timeUp()) {
  console.log(`Trying ${skipped.length} skipped places again`);
  await sleep(60000);
  for (const c of skipped) {
    if (timeUp()) break;
    if (!(await fetchPlace(c))) {
      // Still nothing: leave it empty so the run can finish (the app keeps its own list for that place).
      if (process.env.OSM_LAST_SITTING) out[c.slug] = '';
      console.warn(`  ${c.slug}: no hotels this time`);
    }
    await sleep(PAUSE_MS);
  }
}
const got = Object.keys(out).length;
const missing = centres.filter((c) => !(c.slug in out)).map((c) => c.slug);
const complete = missing.length === 0;
const today = new Date().toISOString().slice(0, 10);
const body = `/**
 * Named hotels, resorts and guesthouses around each place, from OpenStreetMap (made by scripts/fetch-osm-hotels.mjs on
 * ${today}; up to ${PER_PLACE} a place, better-known ones first). Generated: don't edit by hand, run the script again.
 * ${complete ? 'COMPLETE: every place has been asked for.' : `PARTLY DONE: ${missing.length} places still to fetch (run the script again).`}
 *
 * Data © OpenStreetMap contributors (https://www.openstreetmap.org/copyright). This list is made available under the
 * Open Database Licence 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).
 *
 * Each place: "name|kind|stars|area" joined by ";". kind: h hotel, r resort, g guesthouse. stars: 1–5 or empty.
 */
export const OSM_HOTELS: Record<string, string> = ${JSON.stringify(out, null, 2)};
`;
writeFileSync(OUT, body);
console.log(`Wrote ${got} of ${centres.length} places${complete ? '' : `; still to do: ${missing.join(', ')}`}`);
// Tell the GitHub job whether another sitting is needed.
if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, `complete=${complete}\n`, { flag: 'a' });
