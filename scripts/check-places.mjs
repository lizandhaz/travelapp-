// Checks every hotel and restaurant we show against OpenStreetMap's place search (Nominatim) for the data check
// (owner, 1 Dec 2026: "check each one is a real, currently operating place, in the right destination, with the right
// name, type, location, price level and website"). Read-only: writes scripts/out/place-check.json for review; nothing in
// the app changes. Run by the GitHub job "Check hotels and restaurants" (.github/workflows/check-places.yml); the cloud
// session can't reach OpenStreetMap. One request a second, as Nominatim's usage policy asks.
// Data © OpenStreetMap contributors, ODbL.
//
//   node --experimental-strip-types --no-warnings --import ./tests/register.mjs scripts/check-places.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const { placeDetails } = await import('../src/lib/placeDetails.ts');
const { places } = await import('../src/lib/sample.ts');
const { placeCentres, placeMaps } = await import('../src/lib/placeMaps.ts');
const { sampleCountry } = await import('../src/lib/placeFeatures.ts');
const { STAY_CATALOG } = await import('../src/lib/stayCatalog.ts');
const { STAY_GUIDE } = await import('../src/lib/stayGuide.ts');

const OUT = new URL('./out/place-check.json', import.meta.url);
const BUDGET_MS = (Number(process.env.CHECK_BUDGET_MIN) || 300) * 60000;
const started = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const km = (a, b) => {
  const r = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
const ALIAS = { England: 'United Kingdom', Scotland: 'United Kingdom', Wales: 'United Kingdom', 'Northern Ireland': 'United Kingdom', UK: 'United Kingdom', USA: 'United States', 'Turks and Caicos': 'Turks and Caicos Islands', Czechia: 'Czechia' };
const inCountry = (display, country) => !country || display.includes(ALIAS[country] ?? country) || display.includes(country);

async function search(q, box) {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  const p = { q, format: 'jsonv2', limit: '5', extratags: '1', 'accept-language': 'en' };
  if (box) Object.assign(p, { bounded: '1', viewbox: box.join(',') });
  url.search = new URLSearchParams(p).toString();
  for (let tryNo = 0; tryNo < 3; tryNo++) {
    await sleep(1100 + tryNo * 3000);
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'COVA travel app data check (GitHub Actions, run by hand)' }, signal: AbortSignal.timeout(30000) });
      if (res.status === 429 || res.status >= 500) continue;
      if (!res.ok) return [];
      return await res.json();
    } catch {
      // try again
    }
  }
  return null;
}

/** "Il Pescatore, Porto Cervo" → also "Il Pescatore"; "Hotel Cala di Volpe" → also "Cala di Volpe". */
function variants(name) {
  const out = [name];
  const head = name.split(/,| – | - /)[0].trim();
  if (head !== name) out.push(head);
  const bare = head.replace(/^(hotel|the|hôtel|albergo|grand hotel)\s+/i, '');
  if (bare !== head && bare.length > 3) out.push(bare);
  return out.slice(0, 2);
}
const pick = (h) => ({
  name: h.name || h.display_name.split(',')[0],
  type: `${h.category ?? h.class}/${h.type}`,
  at: [+(+h.lat).toFixed(5), +(+h.lon).toFixed(5)],
  website: h.extratags?.website ?? h.extratags?.['contact:website'] ?? h.extratags?.url ?? null,
  stars: h.extratags?.stars ?? null,
  closed: Object.keys(h.extratags ?? {}).filter((k) => /^(disused|abandoned|was|demolished|closed)/.test(k) || (k === 'opening_hours' && /closed|off/i.test(h.extratags[k]))).join(' ') || null,
  display: h.display_name.slice(0, 160),
});

// What to check: each place page's stays and restaurants, the extra hotel list, then the hotel guide (names not already
// checked on a page).
const jobs = [];
for (const place of places) {
  const d = placeDetails[place.slug];
  const c = placeCentres[place.slug];
  if (!d || !c) continue;
  const country = sampleCountry(place.slug) ?? '';
  const pins = (placeMaps[place.slug]?.pins ?? []).map((p) => p.ll).filter(Boolean);
  const lats = [c.at[0], ...pins.map((p) => p[0])];
  const lons = [c.at[1], ...pins.map((p) => p[1])];
  const pad = Math.max(c.span * 0.8, 0.12);
  const box = [Math.min(...lons) - pad, Math.max(...lats) + pad, Math.max(...lons) + pad, Math.min(...lats) - pad].map((x) => +x.toFixed(4));
  const where = { slug: place.slug, place: place.name, country, centre: c.at, box };
  for (const s of d.stays) jobs.push({ ...where, source: 'page', kind: 'stay', name: s.name, ourType: s.type, sub: s.sub });
  for (const e of d.eats) jobs.push({ ...where, source: 'page', kind: 'eat', name: e.name, priceLevel: e.priceLevel, what: e.what });
  for (const row of STAY_CATALOG[place.slug] ?? []) jobs.push({ ...where, source: 'catalog', kind: 'stay', name: row[0], ourType: row[1], area: row[3] });
}
const checked = new Set(jobs.map((j) => j.name.toLowerCase()));
for (const [area, country, towns, stays] of STAY_GUIDE) {
  for (const raw of stays.split('|')) {
    const name = raw.replace(/^[\^+~*]/, '');
    if (checked.has(name.toLowerCase())) continue;
    checked.add(name.toLowerCase());
    jobs.push({ slug: null, place: area, country, towns: towns.split('|'), source: 'guide', kind: 'stay', name, ourType: { '^': 'Villa', '+': 'B&B', '~': 'Hostel', '*': 'Other' }[raw[0]] ?? 'Hotel' });
  }
}

// Carry on from an earlier sitting.
const done = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')).results : [];
const doneKey = new Set(done.map((r) => `${r.source}|${r.place}|${r.name}`));
const results = [...done];
console.log(`${jobs.length} to check, ${done.length} already done`);
const save = () => {
  mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ made: new Date().toISOString(), note: 'Data © OpenStreetMap contributors, ODbL', total: jobs.length, results }, null, 1));
};

let i = 0;
for (const job of jobs) {
  if (doneKey.has(`${job.source}|${job.place}|${job.name}`)) continue;
  if (Date.now() - started > BUDGET_MS) break;
  let found = null;
  let how = null;
  const candidates = [];
  for (const q of variants(job.name)) {
    // Near the place first (page items), else anywhere in its country (and, for the guide, the area's name with it).
    const tries = job.box ? [[q, job.box, 'near'], [q, null, 'country']] : [[`${q}, ${job.place}`, null, 'area'], [q, null, 'country']];
    for (const [text, box, kind] of tries) {
      const hits = await search(text, box);
      if (hits == null) break;
      const ok = hits.filter((h) => kind === 'near' || inCountry(h.display_name, job.country));
      for (const h of ok.slice(0, 3)) candidates.push({ q: text, how: kind, ...pick(h) });
      if (ok.length) {
        found = { q: text, ...pick(ok[0]) };
        how = kind;
        break;
      }
    }
    if (found) break;
  }
  if (found && job.centre) found.kmFromPlace = +km(job.centre, found.at).toFixed(1);
  const { box, ...rest } = job;
  results.push({ ...rest, how, found, candidates: candidates.slice(0, 4) });
  if (++i % 20 === 0) {
    save();
    console.log(`${results.length} of ${jobs.length}`);
  }
}
save();
console.log(`Saved ${results.length} of ${jobs.length}: ${results.filter((r) => r.found).length} found.`);
