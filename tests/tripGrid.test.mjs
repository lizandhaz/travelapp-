import assert from 'node:assert/strict';
import { test } from 'node:test';

import { blockSize, byYear, gridBlocks } from '../src/lib/tripGrid.ts';

const n = (count) => Array.from({ length: count }, (_, i) => i);
const flat = (blocks) => blocks.flatMap((b) => (b.kind === 'wide' ? [b.item] : b.kind === 'pair' ? [b.left, b.right] : [b.left[0], b.right[0], b.left[1], b.right[1]]));

test('every trip is shown once, in order, whatever the count', () => {
  for (const hero of [true, false])
    for (let c = 0; c <= 37; c++) {
      const blocks = gridBlocks(n(c), hero);
      assert.deepEqual(flat(blocks), n(c), `${c} trips, hero ${hero}`);
      assert.equal(blocks.reduce((s, b) => s + blockSize(b), 0), c);
    }
});

test('the first trip is the big postcard, and nothing sits alone in half a row', () => {
  assert.deepEqual(gridBlocks([1], true), [{ kind: 'wide', item: 1, big: true }]);
  const five = gridBlocks(n(5), true);
  assert.deepEqual(five.map((b) => b.kind), ['wide', 'stagger']);
  const four = gridBlocks(n(4), true);
  assert.deepEqual(four.map((b) => b.kind), ['wide', 'pair', 'wide']);
  assert.equal(four[2].big, false);
  // A later year with an odd number starts with a wide one (not big).
  const three = gridBlocks(n(3), false);
  assert.deepEqual(three.map((b) => b.kind), ['wide', 'pair']);
  assert.equal(three[0].big, false);
});

test('staggered blocks swap sides so the page has rhythm', () => {
  const blocks = gridBlocks(n(9), true).filter((b) => b.kind === 'stagger');
  assert.deepEqual(blocks.map((b) => b.flip), [false, true]);
});

test('trips group under their year in the order given', () => {
  const groups = byYear(['2026-08', '2026-05', '2025-12', '2024-01'], (t) => t.slice(0, 4));
  assert.deepEqual(groups.map((g) => [g.year, g.items.length]), [['2026', 2], ['2025', 1], ['2024', 1]]);
});
