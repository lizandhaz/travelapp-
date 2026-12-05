// Find friends (owner, 5 Dec 2026): instant matches from people you know, then the database's list; hints; Recent.
// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addRecent, answeredFor, matchKnown, MAX_RECENT, personHint, removeRecent, resultsFor, withStatus } from '../src/lib/peopleSearch.ts';

const P = (id, name, handle, extra = {}) => ({ id, name, handle, avatarPath: null, isPublic: false, status: 'none', followsYou: false, mutuals: 0, followedBy: null, ...extra });
const haz = P('2', 'Haz Smith', 'haz', { status: 'following', followsYou: true });
const harriet = P('3', 'Harriet Jones', 'harriet_j', { status: 'following' });
const hannah = P('4', 'Hannah Teen', 'hannah', { followsYou: true });
const zoe = P('6', 'Zoë Hart', 'zoe_hart');
const known = [hannah, harriet, haz, zoe];

test('people you know show from the first letter: best match first, then the closest friends', () => {
  assert.deepEqual(matchKnown('h', known).map((p) => p.name), ['Haz Smith', 'Harriet Jones', 'Hannah Teen', 'Zoë Hart']);
  assert.deepEqual(matchKnown('HAR', known).map((p) => p.name), ['Harriet Jones', 'Zoë Hart']);
  assert.deepEqual(matchKnown('@haz', known).map((p) => p.name), ['Haz Smith'], 'a username, with @');
  assert.deepEqual(matchKnown('zoe', known).map((p) => p.name), ['Zoë Hart'], 'accents ignored');
  assert.deepEqual(matchKnown('jones', known).map((p) => p.name), ['Harriet Jones'], 'last name');
  assert.deepEqual(matchKnown('harriet jones', known).map((p) => p.name), ['Harriet Jones'], 'full name');
  assert.deepEqual(matchKnown('hariet', known).map((p) => p.name), ['Harriet Jones'], 'a slip');
  assert.deepEqual(matchKnown('   ', known), []);
});

test('the database list takes over once it has answered for what is typed, with people you know it missed after it', () => {
  const stranger = P('10', 'Harry Common', 'harry_c', { mutuals: 2, followedBy: 'Haz Smith' });
  assert.deepEqual(resultsFor('har', known, null).map((p) => p.id), ['3', '6'], 'instant: people you know');
  assert.deepEqual(resultsFor('har', known, { query: 'ha', people: [stranger] }).map((p) => p.id), ['3', '6'], 'an answer for older text is ignored');
  assert.deepEqual(resultsFor('Har ', known, { query: 'har', people: [stranger, harriet] }).map((p) => p.id), ['10', '3', '6']);
  assert.equal(answeredFor('har', { query: 'HAR' }), true);
  assert.equal(answeredFor('harr', { query: 'har' }), false, 'no "No one found" while still looking');
});

test('hints: follows you, followed by someone you follow', () => {
  assert.equal(personHint(hannah), 'Follows you');
  assert.equal(personHint(P('x', 'A', 'a', { mutuals: 1, followedBy: 'Harriet Jones' })), 'Followed by Harriet');
  assert.equal(personHint(P('x', 'A', 'a', { mutuals: 3, followedBy: 'Harriet Jones' })), 'Followed by Harriet + 2 more');
  assert.equal(personHint(zoe), null);
});

test('Recent: newest first, once each, 15 at most; × and Clear all', () => {
  let list = [];
  list = addRecent(list, haz);
  list = addRecent(list, zoe);
  list = addRecent(list, haz);
  assert.deepEqual(list.map((p) => p.id), ['2', '6']);
  assert.deepEqual(Object.keys(list[0]).sort(), ['avatarPath', 'handle', 'id', 'name'], 'only what is needed to show them');
  for (let i = 0; i < 20; i++) list = addRecent(list, P(`p${i}`, `Person ${i}`, `p${i}`));
  assert.equal(list.length, MAX_RECENT);
  assert.equal(list[0].id, 'p19');
  assert.deepEqual(removeRecent([haz, zoe], '2').map((p) => p.id), ['6']);
});

test('a follow shows straight away (Requested for a private account)', () => {
  assert.equal(withStatus([zoe, haz], '6', 'requested')[0].status, 'requested');
  assert.equal(withStatus([zoe, haz], '6', 'requested')[1].status, 'following');
});
