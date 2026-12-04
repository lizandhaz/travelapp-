// Shared boards (owner, 4 Dec 2026): the header's "You + Haz" / "Shared with 3", faces, "Added by", most loved first,
// join codes and the invite message. The database rules are tested on Postgres (see the pull request).
// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addedByLine, boardPostcardLine, byLoved, canEdit, cleanCode, faceStack, inviteLink, inviteMessage, isShared, looksLikeCode, sharedLabel } from '../src/lib/boardPeople.ts';

const person = (id, name, role = 'editor', status = 'member', joinedAt = `2026-12-0${id.length}`) => ({ userId: id, name, handle: name.toLowerCase(), avatarPath: null, role, status, joinedAt });
const liz = person('liz', 'Liz Green', 'owner');
const haz = person('haz', 'Haz Smith');

test('one person: not shared, no label', () => {
  assert.equal(isShared([liz]), false);
  assert.equal(sharedLabel([liz], 'liz'), null);
  // An invite isn't someone on the board yet.
  assert.equal(sharedLabel([liz, person('sam', 'Sam', 'editor', 'invited')], 'liz'), null);
});

test('two people: "You + Haz" for the owner, "You + Liz" for Haz', () => {
  assert.equal(sharedLabel([liz, haz], 'liz'), 'You + Haz');
  assert.equal(sharedLabel([liz, haz], 'haz'), 'You + Liz');
  // An under-18 you don't know isn't named.
  assert.equal(sharedLabel([liz, person('kid', 'A member')], 'liz'), 'Shared with 1');
});

test('six or more: "Shared with N", four faces at most with "+N"', () => {
  const many = [liz, ...['a', 'bb', 'ccc', 'dddd', 'eeeee', 'ffffff', 'ggggggg'].map((id) => person(id, `P ${id}`))];
  assert.equal(sharedLabel(many, 'liz'), 'Shared with 7');
  assert.equal(sharedLabel(many, 'a'), 'Shared with 7');
  const { faces, more } = faceStack(many);
  assert.equal(faces.length, 3);
  assert.equal(more, 5);
  assert.equal(faces[0].userId, 'liz', 'the owner comes first');
  // Exactly four people: four faces, no "+".
  assert.deepEqual(faceStack(many.slice(0, 4)).more, 0);
  // People who left or are only invited aren't in the faces.
  assert.equal(faceStack([liz, person('x', 'X', null, 'former'), person('y', 'Y', 'editor', 'invited')]).faces.length, 1);
});

test('"Added by" names the person (or you), and says nothing when we don\'t know', () => {
  const people = [liz, haz];
  assert.equal(addedByLine('haz', people, 'liz'), 'Added by Haz');
  assert.equal(addedByLine('liz', people, 'liz'), 'Added by you');
  assert.equal(addedByLine(null, people, 'liz'), null);
  assert.equal(addedByLine('gone', people, 'liz'), null);
  // Someone who left keeps their name on what they added.
  assert.equal(addedByLine('sam', [...people, person('sam', 'Sam Lee', null, 'former')], 'liz'), 'Added by Sam');
});

test('roles: owners and editors edit, viewers look', () => {
  assert.ok(canEdit('owner') && canEdit('editor'));
  assert.ok(!canEdit('viewer') && !canEdit(null));
});

test('most loved first, ties keep their order', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  const hearts = { c: { count: 3, mine: true }, b: { count: 1, mine: false }, d: { count: 1, mine: false } };
  assert.deepEqual(byLoved(items, hearts).map((x) => x.id), ['c', 'b', 'd', 'a']);
  assert.deepEqual(byLoved(items, {}).map((x) => x.id), ['a', 'b', 'c', 'd']);
});

test('invite links carry the join code, tidied; nobody types it', () => {
  assert.equal(cleanCode(' k7qf - m2px '), 'K7QFM2PX');
  assert.ok(looksLikeCode('k7qf-m2px'));
  assert.ok(!looksLikeCode('K7QF-M2P'), 'too short');
  assert.ok(!looksLikeCode('K7QF-M2P0'), 'no zeros (they look like O)');
  assert.equal(inviteLink('k7qf-m2px'), 'https://lizandhaz.github.io/travelapp-/join/?c=K7QFM2PX');
  const msg = inviteMessage('Trips with Haz', inviteLink('K7QFM2PX'), 'COVARA', 'Liz Green');
  assert.match(msg, /Liz invited you/);
  assert.match(msg, /https:\/\/lizandhaz\.github\.io\/travelapp-\/join\/\?c=K7QFM2PX/);
  assert.doesNotMatch(msg, /Join a board with a code|enter/i, 'no code to type in');
});

test('board Postcards read naturally', () => {
  assert.equal(boardPostcardLine('board_added', 'Trips with Haz', 3), 'added 3 places to Trips with Haz');
  assert.equal(boardPostcardLine('board_added', 'Trips with Haz', 1), 'added a place to Trips with Haz');
  assert.equal(boardPostcardLine('board_invite', 'Trips with Haz'), 'invited you to Trips with Haz');
  assert.equal(boardPostcardLine('board_deleted', 'Trips with Haz'), 'deleted Trips with Haz');
});
