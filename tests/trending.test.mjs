// "Trending this month" on Explore (src/lib/trending.ts, owner 3 Dec 2026). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getPlace } from '../src/lib/sample.ts';
import { MIN_ACTIVE_PEOPLE, rankByActivity, seasonalPicks, TRENDING_SIZE, trendingList } from '../src/lib/trending.ts';

const DEC = 11;
const zero = { trips: 0, wants: 0, boards: 0, views: 0, p_trips: 0, p_wants: 0, p_boards: 0, p_views: 0 };
const place = (key, c, kind = 'slug') => ({ kind, key, ...zero, ...c });
const counts = (places, active = 200) => ({ day: '2026-12-03', active_people: active, places });

test('no data: ten seasonal picks, all at their best this month, all with photos, all different', () => {
  const { items, source } = trendingList(null, null, DEC);
  assert.equal(source, 'seasonal');
  assert.equal(items.length, TRENDING_SIZE);
  assert.equal(new Set(items.map((i) => i.slug)).size, TRENDING_SIZE);
  for (const i of items) {
    assert.ok(getPlace(i.slug)?.photo, i.slug);
    assert.match(i.reason, /at its best/i);
    assert.equal(i.up, false);
    assert.equal(i.source, 'seasonal');
  }
  assert.deepEqual(items.map((i) => i.rank), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('seasonal picks change with the month', () => {
  const dec = seasonalPicks(11).map((p) => p.slug);
  const jul = seasonalPicks(6).map((p) => p.slug);
  assert.notDeepEqual(dec, jul);
});

test('very little data: still the seasonal list, with the few real trending places first', () => {
  const few = counts([place('crete', { trips: 3, wants: 2 })], 6);
  const { items, source } = trendingList(few, null, DEC);
  assert.equal(source, 'seasonal');
  assert.equal(items.length, TRENDING_SIZE);
  assert.equal(items[0].slug, 'crete');
  assert.equal(items[0].source, 'activity');
  assert.ok(items.slice(1).every((i) => i.source === 'seasonal'));
});

test('lots of data: real activity, posts and saves count more than views', () => {
  const many = counts([
    place('paris', { views: 30 }), // 15
    place('lisbon', { trips: 6 }), // 18
    place('maldives', { wants: 8, boards: 2 }), // 20
    ...['rome', 'santorini', 'bath', 'kyoto', 'zanzibar', 'madeira', 'mallorca', 'corfu'].map((s, i) => place(s, { trips: 1, wants: 1 + (i % 3) })),
  ]);
  const { items, source } = trendingList(many, null, DEC);
  assert.equal(source, 'activity');
  assert.deepEqual(items.slice(0, 3).map((i) => i.slug), ['maldives', 'lisbon', 'paris']);
  assert.equal(items[0].reason, '8 people saved it');
  assert.equal(items[1].reason, '6 trips posted');
  assert.equal(items[2].reason, '30 people looked at it');
});

test('rising places beat ones that are always popular', () => {
  const steady = place('paris', { trips: 6, p_trips: 6 }); // 18 now, 18 before
  const rising = place('madeira', { trips: 5, p_trips: 1 }); // 15 now, 3 before
  const ranked = rankByActivity(counts([steady, rising]));
  assert.equal(ranked[0].slug, 'madeira');
  assert.equal(ranked[0].reason, 'Rising fast');
  assert.ok(ranked[0].rising);
  assert.ok(!ranked[1].rising);
  // Falling places drop below.
  const falling = rankByActivity(counts([place('rome', { trips: 5, p_trips: 20 }), place('bath', { trips: 4, p_trips: 4 })]));
  assert.equal(falling[0].slug, 'bath');
});

test("a trip's place name finds its page, and the same people under a name and its page aren't added twice", () => {
  const r = rankByActivity(counts([place('chania', { trips: 4 }, 'name'), place('crete', { trips: 4, wants: 3 })]));
  assert.equal(r.length, 1);
  assert.equal(r[0].slug, 'crete');
  assert.equal(r[0].score, 4 * 3 + 3 * 2);
  // Places with no page in the app are left out.
  assert.equal(rankByActivity(counts([place('somewhere unknown', { trips: 9 }, 'name')])).length, 0);
});

test('up arrows: higher than a week ago, or new; never on seasonal picks or without last week', () => {
  const lastWeek = counts([place('paris', { trips: 9 }), place('lisbon', { trips: 6 }), place('rome', { trips: 3 })]);
  const now = counts([place('lisbon', { trips: 9 }), place('paris', { trips: 6 }), place('rome', { trips: 3 }), place('kyoto', { trips: 2 })]);
  const { items } = trendingList(now, lastWeek, DEC);
  const up = Object.fromEntries(items.map((i) => [i.slug, i.up]));
  assert.equal(up.lisbon, true); // 2nd → 1st
  assert.equal(up.paris, false); // 1st → 2nd
  assert.equal(up.rome, false); // same
  assert.equal(up.kyoto, false); // new, but last week's list wasn't a full ten, so nothing to climb past
  assert.ok(items.filter((i) => i.source === 'seasonal').every((i) => !i.up));
  assert.ok(trendingList(now, null, DEC).items.every((i) => !i.up));
  // With a full ten last week, a place new to the top ten gets the arrow.
  const ten = ['paris', 'lisbon', 'rome', 'bath', 'kyoto', 'zanzibar', 'madeira', 'mallorca', 'corfu', 'santorini'];
  const full = counts(ten.map((s, i) => place(s, { trips: 20 - i })));
  const withNew = counts([place('maldives', { trips: 30 }), ...ten.slice(0, 9).map((s, i) => place(s, { trips: 20 - i }))]);
  const r = trendingList(withNew, full, DEC).items;
  assert.equal(r[0].slug, 'maldives');
  assert.equal(r[0].up, true);
});

test("a place named after its country doesn't repeat it", () => {
  const sa = trendingList(counts([place('southafrica', { trips: 9 })]), null, DEC).items.find((i) => i.slug === 'southafrica');
  assert.ok(sa);
  assert.equal(sa.country, '');
});

test(`switches to real trending at ${MIN_ACTIVE_PEOPLE} active people`, () => {
  const p = [place('crete', { trips: 4 })];
  assert.equal(trendingList(counts(p, MIN_ACTIVE_PEOPLE - 1), null, DEC).source, 'seasonal');
  assert.equal(trendingList(counts(p, MIN_ACTIVE_PEOPLE), null, DEC).source, 'activity');
  // Still ten: topped up from the seasonal picks when real trending has fewer.
  assert.equal(trendingList(counts(p, MIN_ACTIVE_PEOPLE), null, DEC).items.length, TRENDING_SIZE);
});

test('at launch (no activity the month before) nothing claims to be rising', () => {
  const r = rankByActivity(counts([place('crete', { trips: 6 }), place('paris', { views: 20 })]));
  assert.ok(r.every((x) => !x.rising && x.reason !== 'Rising fast'));
});
