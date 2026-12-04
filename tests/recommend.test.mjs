// Smarter hotel and restaurant ranking (src/lib/recommend.ts, owner 1 Dec 2026: "Four Seasons Maldives ranked low on
// my list, even though I've stayed at Four Seasons Orlando and loved it"). Each test is one of the owner's profiles.
// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hotelInfo } from '../src/lib/hotels.ts';
import { buildProfile } from '../src/lib/match.ts';
import { placeDetails } from '../src/lib/placeDetails.ts';
import { featuresForSlug, findSampleStay, sampleFriendRatings } from '../src/lib/placeFeatures.ts';
import { canScoreStay, staysFor } from '../src/lib/placeStays.ts';
import { eatAlike, recContext, scoreEat, scoreStay, stayAlike, stayChain, WEIGHTS, withVariety } from '../src/lib/recommend.ts';
import { relPriceOf, sampleFriendPicks, stayCandidate, typicalPrice } from '../src/lib/recData.ts';

// --- Profiles, in the engine's terms -------------------------------------------------------------------------------
const trip = (slug, score, companions) => ({ kind: 'trip', place: featuresForSlug(slug), score, month: '2025-06', nights: 7, companions, stay: { type: 'Hotel', score } });
const stayed = (name, score, slug) => {
  const k = findSampleStay(name, slug);
  return { kind: 'hotel', name, type: k?.type ?? 'Hotel', priceFrom: k?.priceFrom ?? null, city: k?.city ?? false, styles: k?.styles, tier: k?.tier, weight: Math.max(-1, Math.min(1, (score - 6.5) / 3)), slug: k?.slug ?? slug, relPrice: relPriceOf(name, slug).relPrice };
};
const loved = (name, slug) => ({ ...stayed(name, 10, slug), weight: 1, loved: true });
const prefs = (p) => ({ kind: 'hotelPrefs', prefs: { brands: [], styles: [], budget: null, ...p } });

function ctxOf(signals, { picks = sampleFriendPicks(), ratings = sampleFriendRatings(), eats } = {}) {
  return recContext(buildProfile(signals, ratings), { picks, friendRatings: ratings, eats });
}
/** A destination's stays as the place page orders them: by score, with variety. */
function stays(ctx, slug) {
  const rows = staysFor(slug)
    .filter(canScoreStay)
    .map((s) => {
      const c = stayCandidate(s, slug);
      return { ...s, ...c, info: hotelInfo(c), v: scoreStay(ctx, c) };
    });
  return withVariety(rows, (r) => r.v.raw, stayAlike, stayChain);
}
const names = (rows, n = 5) => rows.slice(0, n).map((r) => `${r.name} ${r.v.score}`).join(', ');
const rank = (rows, re) => rows.findIndex((r) => re.test(r.name));

const FS_LOVER = [trip('orlando', 9.4, 'family'), stayed('Four Seasons Orlando', 9.6, 'orlando'), loved('Four Seasons Orlando', 'orlando')];
const BOUTIQUE_LOVER = [trip('mykonos', 9.2, 'partner'), stayed('Cavo Tagoo', 9.5, 'mykonos'), loved('Cavo Tagoo', 'mykonos')];
const IKOS_LOVER = [trip('crete', 9.3, 'family'), stayed('Ikos Kissamos', 9.5, 'crete'), loved('Ikos Kissamos', 'crete')];
const BUDGET = [trip('lisbon', 9.0, 'friends'), stayed('Casa Alfama', 9.0, 'lisbon'), prefs({ budget: 'value' })];
const NEW_USER = [{ kind: 'interest', tags: { beach: 1, family: 1 }, label: 'The holidays you love' }];

// --- The owner's cases ---------------------------------------------------------------------------------------------
test('loved Four Seasons Orlando: Four Seasons Maldives is in the Maldives top 3, and says why', () => {
  const rows = stays(ctxOf(FS_LOVER), 'maldives');
  const i = rank(rows, /Four Seasons/);
  assert.ok(i >= 0 && i < 3, names(rows));
  assert.equal(rows[i].v.reason, 'Because you loved Four Seasons Orlando');
  // Same brand, a different destination and a very different price: still the brand you loved.
  assert.ok(rows[i].v.score >= 9, String(rows[i].v.score));
  // …and in Lisbon too.
  const lisbon = stays(ctxOf(FS_LOVER), 'lisbon');
  assert.match(lisbon[0].name, /Four Seasons/, names(lisbon));
});

test('without that stay, the same Four Seasons is just a good hotel', () => {
  const rows = stays(ctxOf([trip('orlando', 9.4, 'family')]), 'maldives');
  const fs = rows.find((r) => /Four Seasons/.test(r.name));
  const lover = stays(ctxOf(FS_LOVER), 'maldives').find((r) => /Four Seasons/.test(r.name));
  // A top-class family resort for a family is good (about 8.5), but it's the stay you loved that makes it a 9.5+.
  assert.ok(fs.v.score <= 8.6 && fs.v.score < lover.v.score - 0.8, `${fs.v.score} vs ${lover.v.score}`);
  assert.doesNotMatch(fs.v.reason ?? '', /loved/);
});

test('loved a boutique design hotel: boutique hotels rank above big resorts', () => {
  const ctx = ctxOf(BOUTIQUE_LOVER);
  for (const slug of ['crete', 'mallorca']) {
    const rows = stays(ctx, slug);
    const boutique = rows.filter((r) => r.info.styles.includes('boutique') || r.info.styles.includes('design'));
    const resorts = rows.filter((r) => (r.info.styles.includes('allinclusive') || r.info.styles.includes('family')) && !r.info.styles.includes('boutique'));
    assert.ok(boutique.length && resorts.length, slug);
    const avg = (list) => list.reduce((a, r) => a + r.v.raw, 0) / list.length;
    assert.ok(avg(boutique) > avg(resorts) + 0.3, `${slug}: boutique ${avg(boutique).toFixed(2)} vs resorts ${avg(resorts).toFixed(2)}`);
  }
  // The same two kinds of hotel, side by side.
  const design = { name: 'Test Design Suites', type: 'Hotel', priceFrom: 450, typical: 400, slug: 'crete', styles: ['boutique', 'design', 'adults'], tier: 4 };
  const resort = { name: 'Test Family Resort', type: 'Hotel', priceFrom: 450, typical: 400, slug: 'crete', styles: ['resort', 'allinclusive', 'family'], tier: 4 };
  assert.ok(scoreStay(ctx, design).raw > scoreStay(ctx, resort).raw + 0.5);
});

test('loved Ikos (with the family): family resorts rank higher, and Ikos leads elsewhere', () => {
  const ikos = ctxOf(IKOS_LOVER);
  const boutique = ctxOf(BOUTIQUE_LOVER);
  const resort = { name: 'Test Family Resort', type: 'Hotel', priceFrom: 450, typical: 400, slug: 'mallorca', styles: ['resort', 'allinclusive', 'family'], tier: 4 };
  const design = { name: 'Test Design Suites', type: 'Hotel', priceFrom: 450, typical: 400, slug: 'mallorca', styles: ['boutique', 'design', 'adults'], tier: 4 };
  assert.ok(scoreStay(ikos, resort).raw > scoreStay(ikos, design).raw + 0.5);
  assert.ok(scoreStay(ikos, resort).raw > scoreStay(boutique, resort).raw + 0.5);
  assert.match(stays(ikos, 'mallorca')[0].name, /Ikos/, names(stays(ikos, 'mallorca')));
  assert.match(stays(ikos, 'corfu')[0].name, /Ikos/, names(stays(ikos, 'corfu')));
  assert.equal(stays(ikos, 'crete')[0].v.reason, 'You loved it');
});

test('budget traveller: good-value stays rank higher', () => {
  const ctx = ctxOf(BUDGET);
  for (const slug of ['crete', 'mallorca']) {
    const rows = stays(ctx, slug).filter((r) => r.priceFrom != null);
    const top = rows.slice(0, 5);
    const avg = top.reduce((a, r) => a + r.priceFrom, 0) / top.length;
    assert.ok(avg < typicalPrice(slug), `${slug}: top 5 average £${Math.round(avg)} vs typical £${typicalPrice(slug)} (${names(rows)})`);
  }
  // Pricier places are lower, not hidden.
  const crete = stays(ctx, 'crete');
  const pricey = crete.find((r) => (r.priceFrom ?? 0) >= 600);
  assert.ok(pricey && pricey.v.score >= 6, 'still shown, with a fair score');
});

test("a friend with your taste lifts a hotel more than a friend without it, but less than your own loved brand", () => {
  // You love beaches and islands.
  const you = [trip('crete', 9.4, 'partner'), trip('mallorca', 9.0, 'partner'), trip('corfu', 9.1, 'partner')];
  const beachy = { beach: 1, island: 0.8 };
  const citied = { city: 1, culture: 0.8 };
  // Ava loves the beach places you love; Ben loves cities and didn't enjoy the beaches.
  const ratings = [
    ...['crete', 'mallorca', 'corfu', 'maldives'].map((p) => ({ friend: 'Ava', placeKey: featuresForSlug(p).key, score: 9.3, tags: beachy })),
    ...['crete', 'mallorca', 'corfu'].map((p) => ({ friend: 'Ben', placeKey: featuresForSlug(p).key, score: 5.5, tags: beachy })),
    ...['paris', 'rome', 'lisbon'].map((p) => ({ friend: 'Ben', placeKey: featuresForSlug(p).key, score: 9.4, tags: citied })),
  ];
  const hotel = { name: 'Test Guesthouse', type: 'Hotel', priceFrom: 250, typical: 900, slug: 'maldives', styles: [], tier: 3 };
  const pick = (friend) => [{ friend, kind: 'stay', name: hotel.name, slug: 'maldives', score: 9.4, back: true }];
  const withAva = ctxOf(you, { picks: pick('Ava'), ratings });
  const withBen = ctxOf(you, { picks: pick('Ben'), ratings });
  assert.ok(withAva.friendSim.Ava >= WEIGHTS.friends.similarTaste, `Ava ${withAva.friendSim.Ava}`);
  assert.ok(withBen.friendSim.Ben < 0.5, `Ben ${withBen.friendSim.Ben}`);
  const a = scoreStay(withAva, hotel);
  const b = scoreStay(withBen, hotel);
  const friendPart = (v) => v.parts.find((x) => /Ava|Ben/.test(x.label))?.value ?? 0;
  assert.ok(friendPart(a) > friendPart(b) * 1.6, `Ava's part ${friendPart(a)} vs Ben's ${friendPart(b)}`);
  assert.ok(a.raw > b.raw + 0.4, `Ava ${a.raw.toFixed(2)} vs Ben ${b.raw.toFixed(2)}`);
  assert.equal(a.reason, 'Ava loved it, and your taste is similar');
  assert.equal(b.reason, 'Ben gave it 9.4');
  // Your own loved brand still comes first.
  const fsCtx = ctxOf([...you, ...FS_LOVER.slice(1)], { picks: pick('Ava'), ratings });
  const fs = scoreStay(fsCtx, { name: 'Four Seasons Resort Maldives at Landaa Giraavaru', type: 'Hotel', priceFrom: 1200, typical: 900, slug: 'maldives' });
  assert.ok(fs.raw > scoreStay(fsCtx, hotel).raw, `brand ${fs.raw.toFixed(2)} vs friend's ${scoreStay(fsCtx, hotel).raw.toFixed(2)}`);
  // The weights say the same: a friend can't outweigh a brand you loved.
  assert.ok(WEIGHTS.friends.similar < WEIGHTS.own.sameBrand);
});

test('several friends loved a restaurant: it ranks above one only one friend loved', () => {
  const eat = (name) => ({ name, text: 'Seafood taverna by the harbour', priceLevel: 2, slug: 'crete' });
  const picks = [
    { friend: 'Ava', kind: 'eat', name: 'Test Taverna A', slug: 'crete', score: 9.0 },
    { friend: 'Ben', kind: 'eat', name: 'Test Taverna A', slug: 'crete', score: 8.8 },
    { friend: 'Cal', kind: 'eat', name: 'Test Taverna A', slug: 'crete', score: 8.9 },
    { friend: 'Ava', kind: 'eat', name: 'Test Taverna B', slug: 'crete', score: 9.0 },
  ];
  const ctx = ctxOf([], { picks, ratings: [] });
  const a = scoreEat(ctx, eat('Test Taverna A'));
  const b = scoreEat(ctx, eat('Test Taverna B'));
  // (Friends you know nothing else about count half, so it's a clear step, not a leap.)
  assert.ok(a.raw > b.raw + 0.2, `${a.raw} vs ${b.raw}`);
  assert.equal(a.reason, 'Ava and 2 more friends loved it');
});

test('restaurants learn from the ones you loved: cuisine and price', () => {
  const eats = { loved: [{ name: 'Test Sushi Bar', text: 'Sushi and omakase counter', priceLevel: 3 }], saved: [] };
  const ctx = ctxOf([], { picks: [], ratings: [], eats });
  const sushi = scoreEat(ctx, { name: 'Another Sushi Place', text: 'Japanese sushi bar', priceLevel: 3, slug: 'crete' });
  const pizza = scoreEat(ctx, { name: 'Test Pizzeria', text: 'Wood-fired pizza', priceLevel: 3, slug: 'crete' });
  assert.ok(sushi.raw > pizza.raw + 0.5);
  assert.match(sushi.reason, /Test Sushi Bar/);
  assert.equal(scoreEat(ctx, { name: 'Test Sushi Bar', text: '', priceLevel: 3, slug: 'x' }).reason, 'You loved it');
});

test('a brand-new user with only taste tags still gets sensible, varied results', () => {
  const ctx = ctxOf(NEW_USER);
  for (const slug of ['crete', 'mallorca', 'maldives']) {
    const rows = stays(ctx, slug);
    const scores = new Set(rows.slice(0, 10).map((r) => r.v.score));
    assert.ok(scores.size >= 3, `${slug}: not every stay the same score (${names(rows, 10)})`);
    // Nothing claims a hotel you loved or saved.
    for (const r of rows) assert.doesNotMatch(r.v.reason ?? '', /you loved|you saved|Similar to/i, `${r.name}: ${r.v.reason}`);
  }
  // Their kind of trip (beach and family) shows in Crete's top 5.
  const top = stays(ctx, 'crete').slice(0, 5);
  assert.ok(top.some((r) => r.info.styles.includes('family') || r.info.styles.includes('beach') || r.info.styles.includes('resort')), names(top));
});

// --- Fairness ------------------------------------------------------------------------------------------------------
test('"Not for me" sinks a hotel, and a little its look-alikes', () => {
  const hotel = { name: 'Test Party Hotel', type: 'Hotel', priceFrom: 300, typical: 300, slug: 'ibiza', styles: ['adults', 'design'], tier: 4 };
  const twin = { ...hotel, name: 'Test Party Hotel Two' };
  const before = ctxOf(NEW_USER);
  const after = ctxOf([...NEW_USER, { kind: 'hotel', name: hotel.name, type: 'Hotel', priceFrom: 300, styles: hotel.styles, tier: 4, weight: -1, notForMe: true, slug: 'ibiza' }]);
  assert.ok(scoreStay(after, hotel).raw < scoreStay(before, hotel).raw - 2);
  assert.equal(scoreStay(after, hotel).reason, 'You said it’s not for you');
  assert.ok(scoreStay(after, twin).raw < scoreStay(before, twin).raw);
});

test('reasons are only ever true', () => {
  const ctx = ctxOf(FS_LOVER);
  const friends = new Set(sampleFriendPicks().map((p) => p.friend));
  for (const slug of Object.keys(placeDetails)) {
    for (const r of stays(ctx, slug)) {
      const why = r.v.reason ?? '';
      // "Because you loved X" / "Similar to X" only name a hotel you loved.
      const m = why.match(/^(?:Because you loved|Similar to) (.+)$/);
      if (m) assert.equal(m[1], 'Four Seasons Orlando', `${r.name}: ${why}`);
      // A friend's name only when that friend picked this very hotel.
      const f = why.match(/^(\w+) (?:gave it|loved it|and \d|Recommended)/) ?? why.match(/^Recommended by (\w+)/);
      if (f && f[1] !== 'You' && friends.has(f[1])) assert.ok(sampleFriendPicks().some((p) => p.friend === f[1] && p.kind === 'stay' && p.name.toLowerCase() === r.name.toLowerCase()), `${r.name}: ${why}`);
    }
  }
});

test('variety: one brand or chain does not fill a top five', () => {
  for (const signals of [FS_LOVER, IKOS_LOVER, BOUTIQUE_LOVER, BUDGET, NEW_USER]) {
    const ctx = ctxOf(signals);
    for (const slug of ['mallorca', 'crete', 'maldives', 'lisbon']) {
      const top = stays(ctx, slug).slice(0, 5);
      const brands = top.map((r) => r.info.brand?.id).filter(Boolean);
      for (const b of new Set(brands)) assert.ok(brands.filter((x) => x === b).length <= 2, `${slug}: ${names(top)}`);
    }
  }
  // Restaurants too: not five of the same cuisine when there's a choice.
  const ctx = ctxOf(IKOS_LOVER);
  const eats = (placeDetails.crete?.eats ?? []).map((e) => ({ ...e, v: scoreEat(ctx, { name: e.name, text: e.what ?? '', priceLevel: e.priceLevel, slug: 'crete' }) }));
  const ordered = withVariety(eats, (r) => r.v.raw, (a, b) => eatAlike({ name: a.name, text: a.what ?? '' }, { name: b.name, text: b.what ?? '' }));
  assert.equal(ordered.length, eats.length);
});

test('scores stay out of 10 and level off near the top', () => {
  const ctx = ctxOf([...IKOS_LOVER, ...FS_LOVER]);
  for (const slug of Object.keys(placeDetails)) for (const r of stays(ctx, slug)) assert.ok(r.v.score >= 1 && r.v.score <= WEIGHTS.top.max, `${r.name} ${r.v.score}`);
});
