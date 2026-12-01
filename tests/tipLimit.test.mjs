// Top tips: 20 words at most, shown in full (owner, 1 Dec 2026). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { countWords, limitWords, TIP_WORDS } from '../src/lib/tipLimit.ts';
import { placeDetails } from '../src/lib/placeDetails.ts';

test('typing stops at the word limit, and nothing shorter changes', () => {
  const long = Array.from({ length: 25 }, (_, i) => `word${i + 1}`).join(' ');
  const cut = limitWords(long);
  assert.equal(countWords(cut), TIP_WORDS);
  assert.ok(cut.endsWith('word20'));
  assert.equal(limitWords('Book the early ferry '), 'Book the early ferry ');
  assert.equal(limitWords(''), '');
});

test('every example tip is within the limit', () => {
  for (const [slug, d] of Object.entries(placeDetails)) for (const t of d.tips) assert.ok(countWords(t.tip) <= TIP_WORDS, `${slug}: ${t.tip}`);
});
