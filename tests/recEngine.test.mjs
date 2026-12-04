// The recommendation engine as a whole (owner, 4 Dec 2026: "the heart of the app"): scores spread out and mean
// something, a 9 is rare, example friends say so, and friends can't push the wrong kind of trip. The owner's six cases
// are in tests/recommend.test.mjs (hotels) and tests/personas.test.mjs (places). Weights: src/lib/recWeights.ts.
// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildProfile, placeStart, rankValue, scorePlace, tagRarity } from '../src/lib/match.ts';
import { featuresForSlug, sampleFriendRatings } from '../src/lib/placeFeatures.ts';
import { canScoreStay, staysFor } from '../src/lib/placeStays.ts';
import { stayCandidate, sampleFriendPicks } from '../src/lib/recData.ts';
import { friendModel, friendsPart, likingOf } from '../src/lib/recFriends.ts';
import { recContext, scoreStay } from '../src/lib/recommend.ts';
import { curve, orderValue, REC } from '../src/lib/recWeights.ts';
import { places } from '../src/lib/sample.ts';
import { signalsFor, USERS } from './recUsers.mjs';

const NOW = new Date('2026-12-04');
const rarity = tagRarity(places.map((p) => featuresForSlug(p.slug).tags));
const friends = sampleFriendRatings();
const picks = sampleFriendPicks();

const results = new Map();
/** Every place scored for one of the test users (places they've been left out). */
function placesFor(id) {
  if (!results.has(id)) {
    const { signals } = signalsFor(USERS.find((u) => u.id === id));
    const profile = buildProfile(signals, friends, NOW, rarity);
    const rows = places.map((p) => ({ slug: p.slug, f: featuresForSlug(p.slug), r: scorePlace(profile, featuresForSlug(p.slug), friends) })).filter((x) => x.r.yours == null);
    results.set(id, { profile, rows });
  }
  return results.get(id);
}
const ENGAGED = ['lou', 'sam', 'hendersons', 'jo'];
const share = (xs, pred) => xs.filter(pred).length / xs.length;

test('the curve: fixed, always rising, levels off above 8.6 and never passes 9.9', () => {
  for (let p = 3; p < 13; p += 0.25) assert.ok(curve(p + 0.25) >= curve(p), `curve rises at ${p}`);
  assert.equal(curve(8), 8);
  assert.ok(curve(10) < 9.6 && curve(20) <= 9.9);
  // Being unsure moves the order, never the score shown.
  assert.ok(orderValue(8, 0.2) < orderValue(8, 1));
});

test('scores spread out: an engaged traveller sees a wide range and few ties among the places worth a look', () => {
  for (const id of ENGAGED) {
    const scores = placesFor(id).rows.map((x) => x.r.score);
    assert.ok(Math.max(...scores) - Math.min(...scores) >= 4, `${id}: ${Math.min(...scores)}–${Math.max(...scores)}`);
    // At 7 and above (what Home and Explore lead with), no one score is shared by more than 8% of places.
    const good = scores.filter((s) => s >= 7);
    const counts = {};
    for (const s of good) counts[s.toFixed(1)] = (counts[s.toFixed(1)] ?? 0) + 1;
    assert.ok(Math.max(...Object.values(counts)) <= Math.ceil(scores.length * 0.08), `${id}: ${JSON.stringify(counts)}`);
  }
});

test('a 9 means something: rare for anyone, never for someone we know nothing about', () => {
  for (const id of ENGAGED) {
    const scores = placesFor(id).rows.map((x) => x.r.score);
    assert.ok(scores.some((s) => s >= 9), `${id}: someone with a clear taste gets a few 9s`);
    assert.ok(share(scores, (s) => s >= 9) <= 0.125, `${id}: ${share(scores, (s) => s >= 9)} at 9+`);
    assert.ok(share(scores, (s) => s >= 8) <= 0.5, `${id}: ${share(scores, (s) => s >= 8)} at 8+`);
  }
  for (const id of ['newbie', 'empty']) assert.ok(placesFor(id).rows.every((x) => x.r.score < 9), `${id} has a 9`);
});

test('the order follows the score you see (less a little for being unsure)', () => {
  for (const id of [...ENGAGED, 'newbie']) {
    const rows = [...placesFor(id).rows].sort((a, b) => rankValue(b.r) - rankValue(a.r));
    // Nothing ranks above a place that scores 0.6 more than it.
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < i; j++) assert.ok(rows[i].r.score - rows[j].r.score <= 0.6, `${id}: ${rows[j].slug} ${rows[j].r.score} above ${rows[i].slug} ${rows[i].r.score}`);
  }
});

test('brand new with only taste stamps (first-time setup): their kind of place first, nothing claimed about them', () => {
  const { rows } = placesFor('newbie');
  const top = [...rows].sort((a, b) => rankValue(b.r) - rankValue(a.r)).slice(0, 8);
  assert.ok(top.every((x) => Math.max(x.f.tags.beach ?? 0, x.f.tags.island ?? 0, x.f.tags.coast ?? 0, x.f.tags.food ?? 0) >= 0.5), top.map((x) => x.slug).join(', '));
  for (const x of rows) for (const r of x.r.reasons) assert.doesNotMatch(r, /which you gave|you loved|you saved/i, `${x.slug}: ${r}`);
});

test('example friends say so in every reason that names them', () => {
  for (const id of ENGAGED) {
    for (const x of placesFor(id).rows) {
      for (const r of x.r.reasons) {
        const name = ['Maya', 'Tom', 'Priya', 'Jonah', 'Sophie', 'Sam', 'Harriet'].find((n) => r.startsWith(`${n} `));
        if (name) assert.ok(r.startsWith(`${name} (example)`), `${x.slug}: ${r}`);
      }
    }
  }
  const part = friendsPart([{ friend: 'Maya', score: 9.4, example: true }], friendModel([{ friend: 'Maya', placeKey: 'x', score: 9.4, example: true }], { tags: {}, been: {}, confidence: 0 }));
  assert.match(part.reason, /^Maya \(example\)/);
});

test("friends: a rave lifts, a poor score drops, and a good score is never held against a place", () => {
  const model = friendModel([{ friend: 'Kit', placeKey: 'a', score: 9.6 }, { friend: 'Kit', placeKey: 'b', score: 9.5 }, { friend: 'Kit', placeKey: 'c', score: 9.4 }, { friend: 'Kit', placeKey: 'd', score: 9.7 }], { tags: {}, been: {}, confidence: 0 });
  // Kit scores everything 9.5: their 8.6 is below their usual, but still a good holiday, so it never counts against.
  assert.ok(likingOf({ friend: 'Kit', score: 8.6 }, model.Kit) >= 0);
  assert.ok(likingOf({ friend: 'Kit', score: 9.8 }, model.Kit) > likingOf({ friend: 'Kit', score: 9.5 }, model.Kit));
  assert.ok(likingOf({ friend: 'Kit', score: 6.0 }, model.Kit) < 0);
  // No one friend gives more than half of what friends together can add.
  const one = friendsPart([{ friend: 'Kit', score: 9.9, back: true }], model);
  assert.ok(one.value <= REC.friends.up * REC.friends.maxShare + 1e-9, String(one.value));
  // Each further friend adds a little less, and all together never more than the cap.
  const many = friendsPart(['A', 'B', 'C', 'D', 'E', 'F'].map((f) => ({ friend: f, score: 9.8, back: true })), {});
  assert.ok(many.value <= REC.friends.up + 1e-9 && many.value > one.value, String(many.value));
});

test("friends can't push the wrong kind of trip: a skier's friends' beach raves count for little", () => {
  const skier = placesFor('jo');
  const tropical = skier.rows.filter((x) => (x.f.tags.tropical ?? 0) >= 0.5);
  for (const x of tropical) {
    const friendPart = x.r.breakdown.parts.filter((p) => /\(example\)/.test(p.label)).reduce((a, p) => a + p.value, 0);
    assert.ok(friendPart <= 0.5, `${x.slug}: friends add ${friendPart}`);
    assert.ok(x.r.score < 7.5, `${x.slug} ${x.r.score}`);
  }
});

test('with no friends and nothing about you, a place sits where everyone rates it', () => {
  const profile = buildProfile([], [], NOW, rarity);
  for (const p of places.slice(0, 20)) {
    const f = featuresForSlug(p.slug);
    assert.ok(Math.abs(scorePlace(profile, f, []).score - placeStart(f.baseScore)) <= 0.05, p.slug);
  }
});

test('hotels we know nothing about wait for a score instead of all reading the same', () => {
  const ctx = recContext(buildProfile([], friends, NOW, rarity), { picks, friendRatings: friends });
  // (Not yet Madeira: its eight Pestana hotels share the same facts until the hotel data is filled in.)
  for (const slug of ['crete', 'lisbon', 'maldives', 'mallorca']) {
    const rows = staysFor(slug).map((s) => ({ s, v: scoreStay(ctx, stayCandidate(s, slug)) }));
    const shown = rows.filter((r) => canScoreStay(r.s) || r.v.personal);
    // Hotels with nothing known (no price, class, style or brand) show "No score yet"…
    for (const r of rows.filter((x) => !shown.includes(x))) assert.ok(!r.s.sub?.includes('£') && !r.v.personal, `${slug}: ${r.s.name}`);
    // …and the hand-picked ones aren't one big tie: fewer than half share one score, even for someone we know nothing
    // about. (Luxury brands of the same class still tie until the hotel data is filled in, as do OpenStreetMap's hotels of
    // one brand, set apart a little by their stars.)
    const picked = shown.filter((r) => r.s.source !== 'osm');
    const counts = {};
    for (const r of picked) counts[r.v.score] = (counts[r.v.score] ?? 0) + 1;
    assert.ok(Math.max(...Object.values(counts)) < picked.length / 2, `${slug}: ${JSON.stringify(counts)}`);
  }
});

test('every place page has a real position, not its country’s middle (distance, weather and "Like X" depend on it)', async () => {
  const { positionOf } = await import('../src/lib/geo.ts');
  // (Pages for a whole country are placed at the country.)
  const countries = new Set(['southafrica', 'cyprus', 'tanzania', 'croatia']);
  for (const p of places) if (!countries.has(p.slug)) assert.ok(positionOf({ name: p.name, country: p.country ?? '' }, false), `${p.name} has no position of its own`);
});
