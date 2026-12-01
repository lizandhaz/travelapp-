// Travel maps on everyone's profile (owner, 1 Dec 2026). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { compareMaps, countriesOf, placeHref, sampleMap, uniquePlaces } from '../src/lib/travelMapData.ts';
import { positionOf } from '../src/lib/geo.ts';

test("an example friend's map: every place opens its place page (the friend's trip page was retired, 1 Dec 2026)", () => {
  const priya = sampleMap('priya');
  assert.ok(priya);
  assert.ok(priya.been.length > 0);
  assert.ok(priya.been.every((p) => p.href?.startsWith('/place/')));
  assert.ok(priya.wish.every((p) => p.href?.startsWith('/place/')));
  assert.equal(priya.countries, countriesOf(priya.been));
  assert.equal(sampleMap('nobody'), null);
});

test('each place once, counted by country', () => {
  const list = [
    { name: 'Hydra', country: 'Greece', href: '/a' },
    { name: 'hydra', country: 'Greece', href: '/b' },
    { name: 'Crete', country: 'Greece', href: null },
    { name: 'Paris', country: 'France', href: null },
  ];
  assert.deepEqual(uniquePlaces(list).map((p) => p.href), ['/a', null, null]);
  assert.equal(countriesOf(list), 2);
});

test('compare: places you have both been, and theirs on your Want to go', () => {
  const theirs = { been: [{ name: 'Hydra', country: 'Greece' }, { name: 'Kyoto', country: 'Japan' }, { name: 'Paris', country: 'France' }] };
  const mine = { been: [{ name: 'Paris', country: 'France' }], wish: [{ name: 'Kyoto', country: 'Japan' }, { name: 'Bali', country: 'Indonesia' }] };
  const c = compareMaps(theirs, mine);
  assert.equal(c.both.length, 1);
  assert.equal(c.onYourList.length, 1);
});

test('pins are only ever at town or country level, never an exact spot', () => {
  // Positions come from the built-in list of towns and countries, rounded to a town's centre.
  const p = positionOf({ name: 'Hydra', country: 'Greece' });
  assert.ok(p);
  const unknown = positionOf({ name: "Grandma's house", country: 'Greece' });
  const greece = positionOf({ name: 'Greece', country: 'Greece' });
  assert.deepEqual(unknown, greece);
});

test("a place on someone's map opens its place page when there is one", () => {
  assert.equal(placeHref('Crete'), '/place/crete');
  assert.equal(placeHref('Chania'), '/place/crete');
  assert.equal(placeHref("Grandma's house"), null);
});
