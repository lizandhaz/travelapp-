// "Popular on COVA" (src/lib/suggest.ts, owner 1 Dec 2026): people with taste like yours who are popular here.
// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { exampleSuggestions, rankSuggestions } from '../src/lib/suggest.ts';

const person = (id, places, followers = 10, extra = {}) => ({ id, name: id, handle: id, avatarPath: null, followers, trips: places.length, places, followsYou: false, ...extra });
const beachLover = { tags: { beach: 1, island: 0.8 }, confidence: 0.8 };
const newUser = { tags: {}, confidence: 0 };

test('similar taste ranks above someone just as popular with different taste, and says what you share', () => {
  const r = rankSuggestions([person('cities', ['Paris', 'Rome', 'Prague']), person('beaches', ['Crete', 'Mallorca', 'Maldives'])], beachLover);
  assert.equal(r[0].id, 'beaches');
  assert.match(r[0].reason, /^Also loves (beaches|islands)/);
  assert.ok(r[0].similarity > r[1].similarity + 0.2);
});

test('popularity counts too, so a very popular person with some shared taste can lead', () => {
  const r = rankSuggestions([person('star', ['Crete', 'Paris'], 500), person('niche', ['Crete'], 0)], beachLover);
  assert.equal(r[0].id, 'star');
});

test("before we know your taste: the most popular first, with honest reasons", () => {
  const r = rankSuggestions([person('a', ['Paris'], 3), person('b', ['Crete'], 40), person('c', [], 0, { followsYou: true }), person('d', [], 0)], newUser);
  assert.equal(r[0].id, 'b');
  assert.equal(r[0].reason, '40 followers');
  assert.equal(r.find((x) => x.id === 'c').reason, 'Follows you');
  assert.equal(r.find((x) => x.id === 'd').reason, 'New here');
  for (const x of r) assert.doesNotMatch(x.reason, /taste|loves/);
});

test('someone sharing nothing gets no taste reason', () => {
  const r = rankSuggestions([person('private', [], 7)], beachLover);
  assert.equal(r[0].similarity, 0);
  assert.equal(r[0].reason, '7 followers');
});

test('the example friends make a full row until there are real people', () => {
  const ex = exampleSuggestions();
  assert.ok(ex.length >= 6);
  assert.ok(ex.every((p) => p.example && p.places.length > 0));
  const r = rankSuggestions(ex, beachLover, 10);
  assert.equal(r.length, ex.length);
  assert.ok(r.some((p) => /^Also loves|Similar taste/.test(p.reason)));
});
