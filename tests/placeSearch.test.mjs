// Explore's name search: what people most likely mean comes first (owner, 1 Dec 2026). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { editDistance, norm, searchNames, suggestNames } from '../src/lib/placeSearch.ts';

const first = (q) => searchNames(q)[0];
const top = (q, n = 5) => searchNames(q).slice(0, n).map((h) => h.name);

test('"sard" and "sardinia": Sardinia first, ahead of hotels and pages that only mention sardines', () => {
  assert.equal(first('sard').name, 'Sardinia');
  assert.equal(first('sard').sub, 'Island, Italy');
  assert.equal(first('sardinia').name, 'Sardinia');
  assert.equal(first('Sardinia').name, 'Sardinia');
  assert.ok(!top('sard').includes('Palermo') && !top('sard').includes('Lisbon'));
});

test('other names and slips find the right place', () => {
  assert.equal(first('sardegna').name, 'Sardinia');
  assert.equal(first('sardnia').name, 'Sardinia');
  assert.equal(first('santorini').name, 'Santorini');
  assert.equal(first('santorni').name, 'Santorini');
  assert.equal(first('mallorka').name, 'Mallorca');
  assert.equal(first('majorca').name, 'Mallorca');
  assert.equal(first('nyc').name, 'New York');
  assert.equal(first('NYC').name, 'New York');
});

test('spaces, accents and punctuation don\'t matter', () => {
  assert.equal(first('lake como').name, 'Lake Como');
  assert.equal(first('como').name, 'Lake Como');
  assert.equal(first("cote d'azur").name, 'Nice');
  assert.ok(top("côte d’azur").includes('Monaco'));
  assert.equal(first('vegas').name, 'Las Vegas');
  assert.equal(norm("Côte d'Azur"), 'cote dazur');
});

test('a town opens its destination, and a hotel or restaurant typed by name comes first', () => {
  assert.deepEqual([first('cagliari').name, first('cagliari').sub, first('cagliari').slug], ['Cagliari', 'City, Sardinia', 'sardinia']);
  assert.equal(first('dubrovnik').sub, 'City, Croatia');
  const hotel = first('cala di volpe');
  assert.deepEqual([hotel.name, hotel.kind, hotel.sub], ['Hotel Cala di Volpe', 'hotel', 'Hotel, Sardinia']);
  const eat = first('la gritta');
  assert.deepEqual([eat.name, eat.kind, eat.sub], ['La Gritta', 'restaurant', 'Restaurant, Sardinia']);
});

test('destinations come before hotels for the same kind of match', () => {
  const r = searchNames('santorini');
  assert.equal(r[0].kind, 'place');
  assert.ok(r.findIndex((h) => h.kind === 'hotel') > 0);
});

test('one letter shows well-known destinations, never hotels', () => {
  const r = searchNames('s');
  assert.ok(r.length >= 5);
  assert.ok(r.every((h) => h.kind === 'place' || h.kind === 'town'));
  assert.ok(r.slice(0, 5).every((h) => h.kind === 'place' && /^s/i.test(h.name)));
});

test('a country lists its destinations; liking a place lifts it but never above a better name match', () => {
  assert.ok(searchNames('italy').slice(0, 8).every((h) => /Italy/.test(h.sub)));
  const boosted = searchNames('sa', { boost: (slug) => (slug === 'santorini' ? 1 : 0) });
  assert.equal(boosted[0].name, 'Santorini');
  // A strong fit for Sicily (Palermo's page) can't lift it above Sardinia for "sard".
  assert.equal(searchNames('sard', { boost: (slug) => (slug === 'sicily' ? 1 : 0) })[0].name, 'Sardinia');
});

test('nothing found: close names are suggested', () => {
  assert.equal(searchNames('xqzt').length, 0);
  assert.deepEqual(suggestNames('sardiinnaa').map((h) => h.name)[0], 'Sardinia');
  assert.equal(editDistance('sardnia', 'sardinia'), 1);
});

test('spelling guesses only when nothing really matches', () => {
  assert.ok(!top('sard', 10).includes('Lake Garda'));
  assert.ok(!top('majorca', 10).includes('Menorca'));
  assert.equal(first('santorni').name, 'Santorini');
});
