// Postcard titles: place first, then country, never twice (owner, 1 Dec 2026). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fitTitle, postcardPlace } from '../src/lib/postcardPlace.ts';
import { friendsFeed } from '../src/lib/sample.ts';

test('the city is the title, the country the label', () => {
  assert.deepEqual(postcardPlace({ place: 'Cape Town', country: 'South Africa' }), { title: 'Cape Town', label: 'South Africa' });
  assert.deepEqual(postcardPlace({ place: 'Hydra', region: 'Greece' }), { title: 'Hydra', label: 'Greece' });
  assert.deepEqual(postcardPlace({ place: 'Polignano a Mare', region: 'Puglia, Italy' }), { title: 'Polignano a Mare', label: 'Italy' });
  assert.deepEqual(postcardPlace({ place: 'Marrakech', region: '' }), { title: 'Marrakech', label: 'Morocco' });
});

test('a country on its own is the title with no label, never twice', () => {
  assert.deepEqual(postcardPlace({ place: 'South Africa', region: 'Cape Town & Kruger' }), { title: 'South Africa', label: null });
  assert.deepEqual(postcardPlace({ place: 'Japan', country: 'Japan' }), { title: 'Japan', label: null });
  assert.deepEqual(postcardPlace({ place: 'Sri Lanka', region: 'Sri Lanka' }), { title: 'Sri Lanka', label: null });
});

test('every sample post leads with a place, not a country', () => {
  for (const f of friendsFeed) {
    const { title, label } = postcardPlace({ place: f.place, region: f.region, country: f.country });
    assert.ok(label, `${f.who}'s ${f.place} post has no country under it`);
    assert.notEqual(title, label);
  }
  const sophie = friendsFeed.find((f) => f.who === 'Sophie');
  assert.deepEqual(postcardPlace({ place: sophie.place, region: sophie.region }), { title: 'Cape Town', label: 'South Africa' });
});

test('long names wrap onto two lines and shrink, never cut off', () => {
  const size = fitTitle('Santa Margherita Ligure', 300, 40, 20);
  assert.ok(size < 40 && size >= 20);
  assert.ok('Margherita'.length * size * 0.74 <= 300);
  assert.equal(fitTitle('Hydra', 300, 40, 20), 40);
  assert.ok(fitTitle('Santa Margherita Ligure', 130, 22, 12) >= 12);
});
