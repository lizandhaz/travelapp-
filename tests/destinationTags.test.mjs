import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DESTINATION_TAGS, isStampTag, matchingStamps, STAMP_TAGS, stampsFor } from '../src/lib/destinationTags.ts';
import { places } from '../src/lib/sample.ts';
import { featuresForSlug } from '../src/lib/placeFeatures.ts';

// TasteIcons.tsx and taste.tsx hold JSX, so their keys are read as text.
const icons = readFileSync(new URL('../src/components/TasteIcons.tsx', import.meta.url), 'utf8');
const labels = readFileSync(new URL('../src/lib/taste.tsx', import.meta.url), 'utf8');
const labelBlock = labels.slice(labels.indexOf('export const TASTE_LABELS'), labels.indexOf('};', labels.indexOf('export const TASTE_LABELS')));

test('every destination has 2 to 4 stamps, all from the shared list, none twice', () => {
  for (const p of places) {
    const s = stampsFor(p.slug);
    assert.ok(s.length >= 2 && s.length <= 4, `${p.slug} has ${s.length} stamps`);
    assert.ok(s.every(isStampTag), `${p.slug}: ${s}`);
    assert.equal(new Set(s).size, s.length, `${p.slug} repeats a stamp`);
  }
  // No stamps for slugs that aren't places.
  const slugs = new Set(places.map((p) => p.slug));
  for (const k of Object.keys(DESTINATION_TAGS)) assert.ok(slugs.has(k), `${k} isn't a place`);
});

test('every stamp has its own drawing and a name', () => {
  for (const t of STAMP_TAGS) {
    assert.match(icons, new RegExp(`\\n\\s+${t}: \\{ d:`), `no drawing for ${t}`);
    assert.match(labelBlock, new RegExp(`\\n\\s+${t}: '`), `no name for ${t}`);
  }
});

test('the reviewed examples and matching', () => {
  assert.deepEqual(stampsFor('maldives'), ['beach', 'island', 'romance']);
  assert.deepEqual(stampsFor('crete'), ['beach', 'island', 'food', 'history']);
  assert.deepEqual(matchingStamps('crete', ['history', 'beach', 'ski']), ['beach', 'history']);
  assert.deepEqual(matchingStamps('crete', []), []);
  assert.deepEqual(stampsFor('nowhere'), []);
});

test('stamps feed the matching engine, strongest first', () => {
  const f = featuresForSlug('tanzania');
  assert.ok((f?.tags.wildlife ?? 0) >= 1);
  assert.ok((f?.tags.adventure ?? 0) > 0);
  const c = featuresForSlug('chamonix');
  assert.ok((c?.tags.mountains ?? 0) >= (c?.tags.ski ?? 0) * 0.99);
});

test("every place's stamps lead to a taste page that lists it", async () => {
  const { tastePage } = await import('../src/lib/explore.ts');
  for (const t of STAMP_TAGS) {
    const listed = new Set(tastePage(t).places.map((p) => p.slug));
    for (const p of places) if (stampsFor(p.slug).includes(t)) assert.ok(listed.has(p.slug), `${p.slug} missing from the ${t} page`);
  }
});
