// Hotel search and every stay for a place (src/lib/stayQuery.ts, placeStays.ts; owner, Nov 2026: "I love Ecos on
// Crete, but I couldn't find it"). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildProfile, stayVerdict } from '../src/lib/match.ts';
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
  const p = buildProfile([love('Ikos Kissamos', 550, ['allinclusive', 'resort', 'family'], 4)]);
  const loved = stayVerdict(p, { name: 'Ikos Kissamos', type: 'Hotel', priceFrom: 550, friendScore: null, styles: ['allinclusive', 'resort', 'family'], tier: 4 });
  assert.equal(loved.reason, 'You loved this');
  const kiani = stayVerdict(p, { name: 'Kiani Beach Resort', type: 'Hotel', priceFrom: 400, friendScore: null, styles: ['allinclusive', 'resort', 'family'], tier: 4 });
  const hostel = stayVerdict(p, { name: 'Porto Veneziano Hotel', type: 'Hotel', priceFrom: 130, friendScore: null, styles: ['city'], tier: 3 });
  assert.ok(kiani.score > hostel.score + 0.5, `${kiani.score} vs ${hostel.score}`);
  assert.match(kiani.reason ?? '', /Ikos/);
});
