// A place's map: framing, clusters and names (owner, 1 Dec 2026). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clusterSpots, fitRegion, kmBetween, movedFrom, placeLabels, regionForSpot, sameSpot, toScreen } from '../src/lib/mapView.ts';
import { placeCentres, placeMaps, pinPosition } from '../src/lib/placeMaps.ts';

const W = 350;
const H = 240;
const PAD = { top: 46, right: 30, bottom: 30, left: 30 };
const fallback = { latitude: 0, longitude: 0, latitudeDelta: 1, longitudeDelta: 1 };
const inside = (at, pad = PAD) => at[0] >= pad.left - 0.5 && at[0] <= W - pad.right + 0.5 && at[1] >= pad.top - 0.5 && at[1] <= H - pad.bottom + 0.5;

test('every place map starts with every pin inside the padded frame', () => {
  for (const [slug, map] of Object.entries(placeMaps)) {
    const pts = map.pins.map((p) => pinPosition(slug, p)).filter(Boolean);
    const r = fitRegion(pts, W, H, PAD, 0.02, fallback);
    for (const p of pts) assert.ok(inside(toScreen(p, r, W, H)), `${slug}: a pin at ${p} is cut off`);
  }
});

test('the frame is snug: the furthest pins touch the padding on one side', () => {
  const pts = placeMaps.sardinia.pins.map((p) => pinPosition('sardinia', p));
  const r = fitRegion(pts, W, H, PAD, 0.02, fallback);
  const at = pts.map((p) => toScreen(p, r, W, H));
  const xs = at.map((a) => a[0]);
  const ys = at.map((a) => a[1]);
  const touchesX = Math.abs(Math.min(...xs) - PAD.left) < 1 && Math.abs(Math.max(...xs) - (W - PAD.right)) < 1;
  const touchesY = Math.abs(Math.min(...ys) - PAD.top) < 1 && Math.abs(Math.max(...ys) - (H - PAD.bottom)) < 1;
  assert.ok(touchesX || touchesY, 'not zoomed in as far as it could be');
});

test('one place: centred, and not zoomed in to a single rooftop', () => {
  const r = fitRegion([[41.13, 9.53]], W, H, PAD, 0.02, fallback);
  assert.ok(r.longitudeDelta >= 0.02 - 1e-9);
  const at = toScreen([41.13, 9.53], r, W, H);
  assert.ok(inside(at));
  assert.equal(fitRegion([], W, H, PAD, 0.02, fallback), fallback);
});

test('five and thirty-five places all fit, and close ones cluster until you zoom in', () => {
  const five = [[41.1, 9.4], [41.2, 9.5], [40.9, 9.6], [41.0, 9.45], [41.15, 9.55]];
  const r5 = fitRegion(five, W, H, PAD, 0.02, fallback);
  for (const p of five) assert.ok(inside(toScreen(p, r5, W, H)));

  // 35 spots: a tight town of 25 and 10 spread along a coast.
  const many = [];
  for (let i = 0; i < 25; i++) many.push({ n: i + 1, pos: [41.13 + (i % 5) * 0.002, 9.53 + Math.floor(i / 5) * 0.002] });
  for (let i = 0; i < 10; i++) many.push({ n: 26 + i, pos: [40.3 + i * 0.1, 9.2 + i * 0.05] });
  const r = fitRegion(many.map((m) => m.pos), W, H, PAD, 0.02, fallback);
  for (const m of many) assert.ok(inside(toScreen(m.pos, r, W, H)));
  const zoomedOut = clusterSpots(many, r, W, H);
  assert.ok(zoomedOut.length < many.length, 'the town should be one cluster');
  assert.equal(zoomedOut.reduce((t, c) => t + c.members.length, 0), many.length, 'every spot is in exactly one group');
  // No two groups overlap.
  for (const a of zoomedOut) for (const b of zoomedOut) if (a !== b) assert.ok(Math.abs(a.at[0] - b.at[0]) >= 20 || Math.abs(a.at[1] - b.at[1]) >= 15);

  // Zoom in on the town: it splits.
  const town = many.slice(0, 25);
  const rTown = fitRegion(town.map((m) => m.pos), W, H, PAD, 0.002, fallback);
  const zoomedIn = clusterSpots(town, rTown, W, H);
  assert.ok(zoomedIn.length > 5, `only ${zoomedIn.length} groups when zoomed in`);
});

test('spots on the very same building are one spot at any zoom', () => {
  assert.ok(sameSpot([{ n: 1, pos: [45.9, 9.1] }, { n: 2, pos: [45.9001, 9.1001] }]));
  assert.ok(!sameSpot([{ n: 1, pos: [45.9, 9.1] }, { n: 2, pos: [45.91, 9.1] }]));
});

test('Sardinia: the pins are where the places are', () => {
  const at = (n) => pinPosition('sardinia', placeMaps.sardinia.pins.find((p) => p.n === n));
  // Su Gologone is in the hills east of Oliena (about 40.29, 9.49): it was 6 km out.
  assert.ok(kmBetween(at(5), [40.2906, 9.4915]) < 1.5);
  // Everything else is in the north-east, around the Costa Smeralda and La Maddalena.
  for (const p of placeMaps.sardinia.pins) if (p.n !== 5) assert.ok(kmBetween(pinPosition('sardinia', p), [41.13, 9.48]) < 30, p.name);
  assert.ok(placeCentres.sardinia);
});

test('names never cover another pin or name, and never run off the map', () => {
  const pins = [
    { n: 1, name: 'Hotel Cala di Volpe', at: [100, 100] },
    { n: 2, name: 'Petra Segreta Resort & Spa', at: [120, 104] },
    { n: 3, name: 'La Gritta', at: [340, 60] },
    { n: 4, name: 'Il Pescatore', at: [200, 230] },
  ];
  const boxes = [...placeLabels(pins, W, H).entries()];
  assert.ok(boxes.some(([n]) => n === 1), 'the best pick keeps its name');
  for (const [, b] of boxes) assert.ok(b.x >= 4 && b.y >= 4 && b.x + b.w <= W - 4 && b.y + b.h <= H - 4);
  for (const [n, a] of boxes) for (const [m, b] of boxes) if (n !== m) assert.ok(!(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h));
});

test('picking a spot inside a cluster zooms in until it stands on its own', () => {
  const town = [];
  for (let i = 0; i < 12; i++) town.push({ n: i + 1, pos: [41.13 + (i % 4) * 0.003, 9.53 + Math.floor(i / 4) * 0.003] });
  const far = { n: 13, pos: [40.29, 9.49] };
  const all = [...town, far];
  const r = fitRegion(all.map((s) => s.pos), W, H, PAD, 0.02, fallback);
  assert.ok(clusterSpots(all, r, W, H).find((c) => c.members.includes(town[5])).members.length > 1);
  const to = regionForSpot(town[5], all, r, W, H, W / 2, 90);
  assert.equal(clusterSpots(all, to, W, H).find((c) => c.members.includes(town[5])).members.length, 1);
  const at = toScreen(town[5].pos, to, W, H);
  assert.ok(Math.abs(at[0] - W / 2) < 1 && Math.abs(at[1] - 90) < 1, `landed at ${at}`);
  assert.ok(movedFrom(to, r));
  assert.ok(!movedFrom(r, r));
});
