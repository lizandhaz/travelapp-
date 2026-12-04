// Inviting people by typing their name (owner, 4 Dec 2026): forgiving matching, people you know first, never yourself
// or anyone twice. The database side (strangers from two letters, adults only) is tested on Postgres.
// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canAdd, invitedLine, matchScore, mergePeople, plainQuery, rankInvitees } from '../src/lib/inviteSearch.ts';

const p = (id, name, handle, iFollow = false, followsYou = false, avatarPath = null) => ({ id, name, handle, avatarPath, iFollow, followsYou });
const haz = p('haz', 'Haz Smith', 'test_haz', true, true);
const harriet = p('har', 'Harriet Jones', 'harriet', true, false);
const hannah = p('han', 'Hannah Teen', 'hannah_t', false, true);
const zoe = p('zoe', 'Zoë Hart', 'zoe_h');
const me = p('me', 'Liz Green', 'test_liz', true, true);

test('typing is forgiving: first names, last names, handles, capitals, accents and "@"', () => {
  assert.equal(plainQuery('  @Zoë '), 'zoe');
  assert.ok(matchScore(haz, 'h') > 0, 'one letter: start of a first name');
  assert.ok(matchScore(haz, 'SMI') > 0, 'last name');
  assert.ok(matchScore(haz, '@test_h') > 0, 'handle');
  assert.ok(matchScore(zoe, 'zoe') > 0, 'accents ignored');
  assert.ok(matchScore(harriet, 'harriot') > 0, 'one slip');
  assert.equal(matchScore(haz, 'm'), 0, 'one letter only matches the start of a word');
  assert.ok(matchScore(haz, 'mi') > 0, 'two letters match inside a name');
  assert.equal(matchScore(haz, 'xyz'), 0);
  assert.ok(matchScore(haz, 'test_haz') > matchScore(haz, 'haz'), 'an exact handle is the best match');
});

test('people you follow each other with come first, then people you follow, then followers, then everyone else', () => {
  assert.deepEqual(rankInvitees('h', [hannah, harriet, haz], [zoe]).map((x) => x.id), ['haz', 'har', 'han', 'zoe']);
  // Within a group, the better match first.
  const hazel = p('hz', 'Hazel Ray', 'hazel', true, true);
  assert.deepEqual(rankInvitees('hazel', [haz, hazel]).map((x) => x.id), ['hz']);
  assert.deepEqual(rankInvitees('jones', [haz, harriet]).map((x) => x.id), ['har']);
  assert.deepEqual(rankInvitees('s', [p('sam', 'Sam Brown', 'sam'), haz]).map((x) => x.id), ['haz', 'sam'], 'closer people first, even on a weaker match');
});

test("the database's finds are kept, merged with people you know, and never include you", () => {
  const found = [p('haz', 'Haz Smith', 'test_haz', false, false, 'haz/avatar.jpg'), p('odd', 'Someone Else', 'abc')];
  const merged = mergePeople([haz], found);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].avatarPath, 'haz/avatar.jpg');
  assert.ok(merged[0].iFollow && merged[0].followsYou);
  const r = rankInvitees('ha', [haz, me], [...found, me], 'me');
  assert.ok(r.some((x) => x.id === 'odd'), 'kept even though the rules here would not match it');
  assert.ok(!r.some((x) => x.id === 'me'), 'never yourself');
  assert.deepEqual(rankInvitees('   ', [haz]), []);
  assert.equal(rankInvitees('a', Array.from({ length: 30 }, (_, i) => p(`x${i}`, `Al ${i}`, `al${i}`))).length, 8);
});

test('nobody twice, not yourself, and not past the board’s limit', () => {
  assert.equal(canAdd([], 'haz', 'me', 20), true);
  assert.equal(canAdd([haz], 'haz', 'me', 20), false);
  assert.equal(canAdd([], 'me', 'me', 20), false);
  assert.equal(canAdd([haz, zoe], 'har', 'me', 2), false);
});

test('the line under the people you add', () => {
  assert.equal(invitedLine([]), '');
  assert.equal(invitedLine(['Haz Smith']), 'Haz will get an invite to add to this board with you.');
  assert.equal(invitedLine(['Haz Smith', 'Tom Reed']), 'Haz and Tom will get an invite to add to this board with you.');
  assert.equal(invitedLine(['Haz Smith', 'Tom', 'A', 'B', 'C']), 'Haz and 4 others will get an invite to add to this board with you.');
});
