// First names, one helper for the whole app (overnight audit 2: there were seven copies, some of which turned
// " Haz Smith" into an empty name). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstName, isHiddenName } from '../src/lib/names.ts';

test('first names: spaces around and between, one word, hidden names kept whole', () => {
  assert.equal(firstName('Haz Smith'), 'Haz');
  assert.equal(firstName('  Haz   Smith '), 'Haz');
  assert.equal(firstName('Zoë'), 'Zoë');
  assert.equal(firstName('A member'), 'A member');
  assert.equal(firstName('Someone'), 'Someone');
  assert.equal(firstName(''), '');
  assert.ok(isHiddenName('A member') && !isHiddenName('Amber'));
});
