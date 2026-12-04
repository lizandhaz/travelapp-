// Hotel search and every stay for a place (src/lib/stayQuery.ts, placeStays.ts; owner, Nov 2026: "I love Ecos on
// Crete, but I couldn't find it"). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildProfile } from '../src/lib/match.ts';
import { recContext, scoreStay } from '../src/lib/recommend.ts';
import { searchHotels, slugForPlaceName, staysFor } from '../src/lib/placeStays.ts';
import { STAY_CATALOG } from '../src/lib/stayCatalog.ts';
import { stayMatchRank } from '../src/lib/stayQuery.ts';

const top = (q) => searchHotels(q, 5).map((h) => h.name);

test('finds Ikos Kissamos from partial names, slips and sound-alikes', () => {
  for (const q of ['Ikos Kissamos', 'ikos kis', 'ecos', 'Ecos Crete', 'ikos crete', 'ikkos kissamos', 'kissamos']) {
    assert.ok(top(q).includes('Ikos Kissamos'), `${q} → ${top(q).join(', ')}`);
  }
  assert.equal(top('ecos crete')[0], 'Ikos Kissamos');
  assert.match(top('ecos')[0], /^Ikos/);
});

test('copes with other spelling slips and accents', () => {
  assert.ok(top('elounda beech').includes('Elounda Beach Hotel & Villas'), top('elounda beech').join(', '));
  assert.ok(top('blue palce').includes('Blue Palace Elounda'), top('blue palce').join(', '));
  assert.ok(top('bahia del duque').includes('Bahía del Duque'));
  assert.ok(top('four seasons lisbon').includes('Four Seasons Hotel Ritz Lisbon'), top('four seasons lisbon').join(', '));
});

test('no match for words that are nowhere in the name', () => {
  assert.equal(stayMatchRank('zzz', { name: 'Ikos Kissamos', where: 'Crete' }), null);
  // A place word alone isn't enough: one word must match the hotel's name.
  assert.equal(stayMatchRank('crete', { name: 'Ikos Kissamos', where: 'Kissamos, Crete' }), null);
});

test('Crete has dozens of stays across prices and styles, including Ikos Kissamos', () => {
  const crete = staysFor('crete');
  assert.ok(crete.length >= 40, String(crete.length));
  assert.ok(crete.some((s) => s.name === 'Ikos Kissamos'));
  const prices = crete.map((s) => Number(s.sub?.match(/£(\d+)/)?.[1])).filter(Boolean);
  assert.ok(Math.min(...prices) <= 120 && Math.max(...prices) >= 550, `${Math.min(...prices)}–${Math.max(...prices)}`);
  for (const style of ['boutique', 'design', 'family', 'allinclusive', 'villas']) assert.ok(crete.some((s) => s.styles?.includes(style)), style);
  // No name twice.
  assert.equal(new Set(crete.map((s) => s.name.toLowerCase())).size, crete.length);
});

test('every catalogue row is well formed', () => {
  for (const [slug, rows] of Object.entries(STAY_CATALOG)) {
    for (const [name, type, price, area] of rows) {
      assert.ok(name.trim() && area.trim(), `${slug}: ${name}`);
      assert.ok(['Hotel', 'Villa', 'B&B', 'Airbnb', 'Other'].includes(type), `${slug}: ${name} ${type}`);
      assert.ok(price >= 40 && price <= 3000, `${slug}: ${name} £${price}`);
    }
  }
});

test('places pick up their area’s guide stays too', () => {
  assert.ok(staysFor('mallorca').length > 8, String(staysFor('mallorca').length));
  assert.ok(staysFor('maldives').some((s) => s.name === 'Cheval Blanc Randheli'));
});

test('a town someone types finds its place page', () => {
  assert.equal(slugForPlaceName('Kissamos'), 'crete');
  assert.equal(slugForPlaceName('Elounda'), 'crete');
  assert.equal(slugForPlaceName('Crete'), 'crete');
  assert.equal(slugForPlaceName('Nowhere-on-Sea'), null);
});

test('loving a hotel lifts hotels like it and says so', () => {
  const love = (name, priceFrom, styles, tier) => ({ kind: 'hotel', name, type: 'Hotel', priceFrom, styles, tier, weight: 1, loved: true });
  const ctx = recContext(buildProfile([love('Ikos Kissamos', 550, ['allinclusive', 'resort', 'family'], 4)]));
  const at = (name, priceFrom, styles, tier) => scoreStay(ctx, { name, type: 'Hotel', priceFrom, typical: 400, slug: 'crete', styles, tier });
  assert.equal(at('Ikos Kissamos', 550, ['allinclusive', 'resort', 'family'], 4).reason, 'You loved it');
  const kiani = at('Kiani Beach Resort', 400, ['allinclusive', 'resort', 'family'], 4);
  const hostel = at('Porto Veneziano Hotel', 130, ['city'], 3);
  assert.ok(kiani.score > hostel.score + 0.5, `${kiani.score} vs ${hostel.score}`);
  assert.match(kiani.reason ?? '', /Ikos/);
});

test('OpenStreetMap hotels join each place after the hand-picked ones, credited and well formed', async () => {
  const { OSM_HOTELS } = await import('../src/lib/osmHotels.ts');
  for (const [slug, raw] of Object.entries(OSM_HOTELS)) {
    for (const row of raw ? raw.split(';') : []) {
      const [name, kind, stars] = row.split('|');
      assert.ok(name && name.trim() === name, `${slug}: "${name}"`);
      assert.ok(['h', 'r', 'g'].includes(kind), `${slug}: ${row}`);
      assert.ok(stars === '' || (Number(stars) >= 1 && Number(stars) <= 5), `${slug}: ${row}`);
    }
  }
  const crete = staysFor('crete');
  const firstOsm = crete.findIndex((s) => s.source === 'osm');
  if (firstOsm >= 0) assert.ok(crete.slice(firstOsm).every((s) => s.source === 'osm'), 'OpenStreetMap stays come last');
});

test('OpenStreetMap names typed in capitals are tidied, and very short ones left out', () => {
  for (const slug of ['crete', 'kyoto', 'paris']) {
    for (const s of staysFor(slug).filter((x) => x.source === 'osm')) {
      assert.ok(s.name.length >= 4, `${slug}: "${s.name}"`);
      assert.ok(s.name.length <= 6 || s.name !== s.name.toUpperCase(), `${slug}: "${s.name}"`);
    }
  }
});

test('the same hotel under two spellings is listed once', async () => {
  const { sameHotel, tellingWords } = await import('../src/lib/placeStays.ts');
  const local = new Set(['paris', 'france', 'bora', 'kyoto', 'japan', 'crete', 'greece']);
  const same = (a, b) => sameHotel(tellingWords(a, local), tellingWords(b, local));
  assert.ok(same('Four Seasons Bora Bora', 'Four Seasons Resort Bora Bora'));
  assert.ok(same('Ritz Paris', 'Le Ritz'));
  assert.ok(same('Iberostar Creta Marine', 'Iberostar Selection Creta Marine'));
  assert.ok(same('Blue Palace', 'Blue Palace, a Luxury Collection Resort'));
  assert.ok(!same('Hilton Kyoto', 'DoubleTree by Hilton Kyoto Higashiyama'));
  assert.ok(!same('Grand Hotel', 'Grand Hotel Villa Serbelloni'));
  assert.ok(!same('Mimaru Kyoto Station', 'Mimaru Kyoto Nijo Castle'));
  const names = staysFor('crete').map((s) => s.name);
  assert.ok(!(names.includes('Iberostar Creta Marine') && names.includes('Iberostar Selection Creta Marine')), 'Iberostar Creta Marine twice');
});

test('a hotel gets a score only when we know something about it (OpenStreetMap: only a brand we know)', async () => {
  const { canScoreStay } = await import('../src/lib/placeStays.ts');
  const base = { type: 'Hotel', match: null, featured: false, sub: 'Price to check', because: null, score: null, photo: null };
  assert.equal(canScoreStay({ ...base, name: 'Kaliviani Traditional Hotel', source: 'osm', stars: null }), false);
  assert.equal(canScoreStay({ ...base, name: 'Avra Imperial Hotel', source: 'osm', stars: 5 }), false);
  assert.equal(canScoreStay({ ...base, name: 'Four Seasons Resort Somewhere', source: 'osm', stars: null }), true);
  // A hand-picked hotel we know nothing about (no price, class or style) waits for data or friends ("No score yet")…
  assert.equal(canScoreStay({ ...base, name: 'Any Guide Hotel', source: 'guide' }), false);
  // …and gets a score once we know its class or style.
  assert.equal(canScoreStay({ ...base, name: 'Any Guide Hotel', source: 'guide', tier: 4 }), true);
  assert.equal(canScoreStay({ ...base, name: 'Any Guide Hotel', source: 'guide', styles: ['boutique'] }), true);
});
