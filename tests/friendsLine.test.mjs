import assert from 'node:assert/strict';
import { test } from 'node:test';

import { friendsBack, goBackLine } from '../src/lib/friendTrips.ts';
import { aboutPlace } from '../src/lib/sample.ts';
import { placeDetails } from '../src/lib/placeDetails.ts';

const p = (who, back) => ({ who, back });

test('the friends line counts the same friends whose faces show, so it always adds up', () => {
  assert.equal(goBackLine([]), null, 'no friends: no line');
  assert.equal(goBackLine([p('Jonah', true)]), 'Jonah would go back');
  assert.equal(goBackLine([p('Jonah', false)]), 'Jonah has been');
  assert.equal(goBackLine([p('Jonah', null)]), 'Jonah has been');
  assert.equal(goBackLine([p('Jonah', true), p('Sam', true)]), '2 friends would go back');
  assert.equal(goBackLine([p('Jonah', true), p('Sam', null)]), '1 of 2 friends would go back', 'not saying is not a yes, and the total is everyone');
  assert.equal(goBackLine([p('Jonah', false), p('Sam', null)]), '2 friends have been');
});

test('on every sample place, the line\'s total is the number of friends shown', () => {
  for (const slug of Object.keys(placeDetails)) {
    const { said } = aboutPlace(slug);
    const who = [...said.map((s) => s.who), ...(placeDetails[slug]?.said ?? []).map((s) => s.who)];
    const backs = friendsBack(slug, who);
    const line = goBackLine(backs);
    if (!backs.length) {
      assert.equal(line, null, slug);
      continue;
    }
    const n = Number(line.match(/^(\d+) friends|of (\d+) friends/)?.slice(1).find(Boolean) ?? 1);
    assert.equal(n, backs.length, `${slug}: "${line}" for ${backs.length} friends`);
  }
});
