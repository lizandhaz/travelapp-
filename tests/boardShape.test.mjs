// Board layouts (src/lib/boardShape.ts; owner, Nov 2026: destination boards vs collections). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { boardCounts, boardDestination, canBeDestination, destinationGroups, isSamePlace } from '../src/lib/boardShape.ts';

let n = 0;
const place = (name, country = 'Greece', slug = null) => ({ id: `i${n++}`, slug, name, country, kind: 'place', parentName: null, parentSlug: null });
const spot = (name, kind, parentName, parentSlug = null) => ({ id: `i${n++}`, slug: null, name, country: 'Greece', kind, parentName, parentSlug });

test('a destination board: the place is the theme, its spots grouped under it', () => {
  // The owner's "Crete 2027": Ikos Kissamos saved, then Crete itself added.
  const items = [place('Crete', 'Greece', 'crete'), spot('Ikos Kissamos', 'stay', 'Crete', 'crete')];
  const d = boardDestination(items);
  assert.equal(d.place.name, 'Crete');
  assert.equal(d.spots.length, 1);
  assert.equal(boardCounts(items, 'destination'), '1 hotel');
  // Before Crete was added: the destination comes from where the spot is.
  assert.equal(boardDestination([spot('Ikos Kissamos', 'stay', 'Crete', 'crete')]).place.name, 'Crete');
});

test('destination counts read naturally, and say when something is elsewhere', () => {
  const items = [place('Crete', 'Greece', 'crete'), spot('Ikos Kissamos', 'stay', 'Crete'), spot('Peskesi', 'eat', 'crete'), spot('Tamam', 'eat', 'Crete'), spot('Balos', 'do', 'Crete'), spot('Loutro', 'gem', 'Crete')];
  assert.equal(boardCounts(items, 'destination'), '1 hotel · 2 restaurants · 1 thing to do · 1 hidden gem');
  assert.equal(boardCounts([place('Crete')], 'destination'), 'Nothing saved yet');
  assert.equal(boardCounts([place('Crete'), spot('Le Pigalle', 'stay', 'Paris')], 'destination'), '1 elsewhere');
  assert.equal(boardCounts([place('Crete'), spot('Ikos Kissamos', 'stay', 'Crete'), spot('Le Pigalle', 'stay', 'Paris')], 'destination'), '1 hotel · 1 elsewhere');
});

test('a collection groups each place with its spots, including spots whose place isn’t saved', () => {
  const items = [place('Paris', 'France', 'paris'), place('Crete', 'Greece', 'crete'), spot('Ikos Kissamos', 'stay', 'Crete', 'crete'), spot('Le Pigalle', 'stay', 'Paris', 'paris'), spot('Bulgari', 'stay', 'Milan')];
  const g = destinationGroups(items);
  assert.deepEqual(g.map((x) => [x.place.name, x.spots.length, !!x.item]), [['Paris', 1, true], ['Crete', 1, true], ['Milan', 1, false]]);
  assert.equal(boardCounts(items, 'collection'), '3 destinations · 3 spots');
  assert.equal(boardCounts([place('Paris')], 'collection'), '1 destination');
  assert.equal(boardCounts([], 'collection'), 'No places yet');
});

test('only a board with at most one place can be a destination board', () => {
  assert.ok(canBeDestination([]));
  assert.ok(canBeDestination([place('Crete'), spot('Ikos', 'stay', 'Crete')]));
  assert.ok(!canBeDestination([place('Crete'), place('Paris', 'France')]));
});

test('the same place by page or by name, ignoring case and accents', () => {
  assert.ok(isSamePlace({ name: 'crete ' }, { name: 'Crete' }));
  assert.ok(isSamePlace({ name: 'Kreta', slug: 'crete' }, { name: 'Crete', slug: 'crete' }));
  assert.ok(isSamePlace({ name: 'Deià' }, { name: 'Deia' }));
  assert.ok(!isSamePlace({ name: 'Paris' }, { name: 'Crete' }));
});
