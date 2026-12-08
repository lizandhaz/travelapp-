// "Your 2026 in postcards" (owner, 8 Dec 2026). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bannerLine, yearShareText, yearSummary, yearToShow } from '../src/lib/yearInTravel.ts';

const trip = (id, month, score, stops) => ({
  id, ownerId: 'me', month, score, visibility: 'friends', stay: null, restaurants: [], tip: null, companions: null, note: null,
  photoPaths: [], createdAt: `${month}-01T10:00:00Z`, wouldReturn: null, dates: null,
  stops: stops.map(([name, country, nights]) => ({ name, country, nights })),
});

const trips = [
  trip('a', '2025-07', 8.0, [['Lisbon', 'Portugal', 4]]),
  trip('b', '2026-03', 8.4, [['Lake Como', 'Italy', 5]]),
  trip('c', '2026-08', 9.2, [['Corfu', 'Greece', 7], ['Paxos', 'Greece', 2]]),
  trip('d', '2026-10', 9.2, [['Porto', 'Portugal', 3]]),
];

test('the banner shows in December (this year) and January (last year) only', () => {
  assert.equal(yearToShow(new Date(2026, 11, 8)), 2026);
  assert.equal(yearToShow(new Date(2027, 0, 20)), 2026);
  assert.equal(yearToShow(new Date(2026, 5, 1)), null);
  assert.equal(yearToShow(new Date(2026, 10, 30)), null);
});

test('a year: its trips, countries in order, new countries, places, nights and the top trip', () => {
  const s = yearSummary(trips, 2026);
  assert.equal(s.trips.length, 3);
  assert.deepEqual(s.countries.map((c) => c.name), ['Italy', 'Greece', 'Portugal']);
  assert.deepEqual(s.newCountries, ['Italy', 'Greece']); // Portugal was 2025
  assert.deepEqual(s.places, ['Lake Como', 'Corfu', 'Paxos', 'Porto']);
  assert.equal(s.nights, 17);
  assert.equal(s.top?.id, 'd'); // a tie on 9.2: the newer one
  assert.deepEqual(s.months, ['2026-03', '2026-08', '2026-10']);
  assert.equal(bannerLine(s), 'You visited 3 countries');
});

test('a quiet year, and the share text (scores with one decimal, no link)', () => {
  const one = yearSummary(trips, 2025);
  assert.equal(bannerLine(one), '1 trip to remember');
  assert.equal(yearSummary(trips, 2024).trips.length, 0);
  const text = yearShareText(yearSummary(trips, 2026), 'COVARA');
  assert.match(text, /My 2026 in postcards/);
  assert.match(text, /3 trips · 3 countries · 17 nights away/);
  assert.match(text, /Top trip: Porto 9\.2/);
  assert.doesNotMatch(text, /http/);
});
