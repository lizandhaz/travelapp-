// Notifications (owner, 5 Dec 2026): one list, newest first, similar ones grouped, real people only.
// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { actionLine, groupNotices, isUnread, noticeHref, ratingNotices, whoLine } from '../src/lib/notifications.ts';

const harriet = { id: 'h', name: 'Harriet Godfrey', avatarPath: null };
const tom = { id: 't', name: 'Tom Smith', avatarPath: null };
const sam = { id: 's', name: 'Sam Lee', avatarPath: null };
const at = (h) => new Date(Date.UTC(2026, 11, 5, 12) - h * 3600000).toISOString();

test('newest first, and each row says who did what', () => {
  const rows = groupNotices([
    { kind: 'new_follower', actor: harriet, createdAt: at(12) },
    { kind: 'like', actor: tom, tripId: 'trip1', place: 'Corfu', createdAt: at(1) },
    { kind: 'comment', actor: sam, tripId: 'trip1', place: 'Corfu', body: ' Looks amazing! ', createdAt: at(3) },
  ]);
  assert.deepEqual(
    rows.map((n) => `${whoLine(n.people)} ${actionLine(n)}`),
    ['Tom Smith liked your Corfu trip', 'Sam Lee commented on your Corfu trip: “Looks amazing!”', 'Harriet Godfrey started following you'],
  );
});

test('three adds to one board by one person become one line', () => {
  const rows = groupNotices([
    { kind: 'board_added', actor: harriet, boardId: 'b1', boardName: 'Trips with Haz ’27', count: 1, createdAt: at(9) },
    { kind: 'board_added', actor: harriet, boardId: 'b1', boardName: 'Trips with Haz ’27', count: 2, createdAt: at(10) },
    { kind: 'board_added', actor: tom, boardId: 'b1', boardName: 'Trips with Haz ’27', count: 1, createdAt: at(9.5) },
  ]);
  assert.equal(rows.length, 2);
  assert.equal(`${whoLine(rows[0].people)} ${actionLine(rows[0])}`, 'Harriet Godfrey added 3 places to Trips with Haz ’27');
  assert.equal(actionLine(rows[1]), 'added a place to Trips with Haz ’27');
  assert.equal(noticeHref(rows[0]), '/list/b1');
});

test('likes on one trip group by person; a like days later starts a new line', () => {
  const rows = groupNotices([
    { kind: 'like', actor: tom, tripId: 'trip1', place: 'Corfu', createdAt: at(1) },
    { kind: 'like', actor: harriet, tripId: 'trip1', place: 'Corfu', createdAt: at(2) },
    { kind: 'like', actor: sam, tripId: 'trip1', place: 'Corfu', createdAt: at(5) },
    { kind: 'like', actor: tom, tripId: 'trip2', place: 'Lisbon', createdAt: at(3) },
    { kind: 'like', actor: harriet, tripId: 'trip1', place: 'Corfu', createdAt: at(80) },
  ]);
  assert.deepEqual(
    rows.map((n) => `${whoLine(n.people)} ${actionLine(n)}`),
    ['Tom and 2 others liked your Corfu trip', 'Tom Smith liked your Lisbon trip', 'Harriet Godfrey liked your Corfu trip'],
  );
  assert.equal(noticeHref(rows[0]), '/trip/trip1');
});

test('two new followers in a day: one line to your followers; one: their profile', () => {
  const two = groupNotices([
    { kind: 'new_follower', actor: harriet, createdAt: at(1) },
    { kind: 'new_follower', actor: tom, createdAt: at(4) },
  ]);
  assert.equal(two.length, 1);
  assert.equal(`${whoLine(two[0].people)} ${actionLine(two[0])}`, 'Harriet and Tom started following you');
  assert.equal(noticeHref(two[0]), '/people?tab=followers');
  const one = groupNotices([{ kind: 'new_follower', actor: harriet, createdAt: at(1) }]);
  assert.equal(noticeHref(one[0]), '/user/h');
});

test('follow requests and board invites are never grouped, and stay unread until answered', () => {
  const rows = groupNotices([
    { kind: 'follow_request', actor: harriet, createdAt: at(1) },
    { kind: 'follow_request', actor: tom, createdAt: at(2) },
    { kind: 'board_invite', actor: sam, boardId: 'b2', boardName: 'Ski trips', createdAt: at(3) },
    { kind: 'board_invite', actor: sam, boardId: 'b3', boardName: 'Islands', createdAt: at(3) },
  ]);
  assert.equal(rows.length, 4);
  assert.equal(actionLine(rows[0]), 'asked to follow you');
  assert.equal(actionLine(rows[2]), 'invited you to Ski trips');
  const later = at(-1); // you opened the page after all of them
  assert.ok(rows.every((n) => isUnread(n, later)), 'waiting ones still count');
  assert.equal(actionLine({ ...rows[2], joined: true }), 'invited you to Ski trips. You joined.');
  assert.equal(isUnread({ ...rows[2], joined: true }, later), false);
  assert.equal(isUnread({ ...rows[0], kind: 'new_follower' }, later), false);
});

test('read and unread go by when you last opened the page', () => {
  const [n] = groupNotices([{ kind: 'like', actor: tom, tripId: 'x', place: 'Corfu', createdAt: at(2) }]);
  assert.equal(isUnread(n, null), true, 'never opened');
  assert.equal(isUnread(n, at(3)), true);
  assert.equal(isUnread(n, at(1)), false);
});

test('a deleted board has nothing to open; a hidden name stays whole', () => {
  const [n] = groupNotices([{ kind: 'board_deleted', actor: { id: 'x', name: 'Someone', avatarPath: null }, boardId: null, boardName: 'Old board', createdAt: at(1) }]);
  assert.equal(noticeHref(n), null);
  assert.equal(`${whoLine(n.people)} ${actionLine(n)}`, 'Someone deleted Old board');
  const two = groupNotices([
    { kind: 'board_joined', actor: { id: 'a', name: 'A member', avatarPath: null }, boardId: 'b', boardName: 'Crete', createdAt: at(1) },
    { kind: 'board_joined', actor: tom, boardId: 'b', boardName: 'Crete', createdAt: at(2) },
  ]);
  assert.equal(`${whoLine(two[0].people)} ${actionLine(two[0])}`, 'A member and Tom joined Crete');
});

test('friends rating places on your boards: Want to go named first, others by board, strangers left out', () => {
  const people = new Map([['t', tom], ['h', harriet]]);
  const boards = [
    { id: 'b1', name: 'Japan 2027', wish: false, items: [{ name: 'Kyoto', slug: 'kyoto', kind: 'place' }, { name: 'lisbon', slug: null, kind: 'place' }] },
    { id: 'w', name: 'Want to go', wish: true, items: [{ name: 'Kyoto', slug: 'kyoto', kind: 'place' }, { name: 'Hotel Arts', slug: null, kind: 'stay' }] },
  ];
  const trips = [
    { id: '1', ownerId: 't', place: 'Kyoto', slug: 'kyoto', score: 9.5, createdAt: at(1) },
    { id: '2', ownerId: 'h', place: 'Lisbon', slug: null, score: 9, createdAt: at(2) },
    { id: '3', ownerId: 'h', place: 'Hotel Arts', slug: null, score: 8, createdAt: at(3) }, // only a stay on a board: not a place
    { id: '4', ownerId: 'stranger', place: 'Kyoto', slug: 'kyoto', score: 8, createdAt: at(4) },
    { id: '5', ownerId: 't', place: 'Paris', slug: 'paris', score: 8, createdAt: at(5) },
  ];
  const rows = groupNotices(ratingNotices(trips, boards, people));
  assert.deepEqual(
    rows.map((n) => `${whoLine(n.people)} ${actionLine(n)}`),
    ['Tom Smith rated Kyoto 9.5. It’s on your Want to go board.', 'Harriet Godfrey rated Lisbon 9.0. It’s on your Japan 2027 board.'],
  );
  assert.equal(noticeHref(rows[0]), '/user/t');
});

test('one friend rating several places on your boards in a day is one line', () => {
  const people = new Map([['t', tom]]);
  const boards = [{ id: 'w', name: 'Want to go', wish: true, items: ['Kyoto', 'Osaka', 'Nara'].map((name) => ({ name, slug: null, kind: 'place' })) }];
  const trips = ['Kyoto', 'Osaka', 'Nara'].map((place, i) => ({ id: `${i}`, ownerId: 't', place, slug: null, score: 9, createdAt: at(i) }));
  const rows = groupNotices(ratingNotices(trips, boards, people));
  assert.equal(rows.length, 1);
  assert.equal(`${whoLine(rows[0].people)} ${actionLine(rows[0])}`, 'Tom Smith rated 3 places on your boards');
});
