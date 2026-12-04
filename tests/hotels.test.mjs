// Hotel taste (src/lib/hotels.ts, scored by src/lib/recommend.ts): brands, class, styles and budget (owner, Nov 2026:
// "I love Ikos resorts, Four Seasons etc, something that's luxury but not too expensive"). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { brandOf, hotelInfo } from '../src/lib/hotels.ts';
import { buildProfile } from '../src/lib/match.ts';
import { placeDetails } from '../src/lib/placeDetails.ts';
import { parseStaySub } from '../src/lib/placeFeatures.ts';
import { priceScale, recContext, scoreStay } from '../src/lib/recommend.ts';
import { sampleFriendPicks, stayCandidate, typicalPrice } from '../src/lib/recData.ts';

const prefs = (p) => ({ kind: 'hotelPrefs', prefs: { brands: [], styles: [], budget: null, ...p } });
const profileOf = (...signals) => buildProfile(signals);
const ctxOf = (profile) => recContext(profile, { picks: sampleFriendPicks() });
const stayVerdict = (profile, stay) => scoreStay(ctxOf(profile), { typical: null, slug: null, ...stay });

/** Every sample stay, scored for a profile, best first. */
function ranked(profile, slug) {
  const ctx = ctxOf(profile);
  const slugs = slug ? [slug] : Object.keys(placeDetails);
  return slugs
    .flatMap((s) =>
      placeDetails[s].stays.map((st) => {
        const { priceFrom } = parseStaySub(st.sub);
        const v = scoreStay(ctx, stayCandidate(st, s));
        return { slug: s, name: st.name, priceFrom, tier: hotelInfo({ name: st.name, type: st.type, priceFrom }).tier, ...v };
      }),
    )
    .sort((a, b) => b.raw - a.raw);
}

test('brands and classes are recognised from the name', () => {
  assert.equal(brandOf('Ikos Porto Petro')?.id, 'ikos');
  assert.equal(brandOf('Four Seasons Hotel Ritz Lisbon')?.id, 'fourseasons');
  assert.equal(brandOf('Grand-Hôtel du Cap-Ferrat, A Four Seasons Hotel')?.id, 'fourseasons');
  assert.equal(brandOf('Amangalla')?.id, 'aman');
  assert.equal(brandOf('Casa Delfino'), null);
  assert.equal(hotelInfo({ name: 'Ikos Andalusia', priceFrom: 450 }).tier, 4);
  // Someone's flat is never a luxury hotel, whatever it costs.
  assert.ok(hotelInfo({ name: 'Chalet Matterhorn View', type: 'Airbnb', priceFrom: 450 }).tier <= 3);
});

test('no hotel taste: a quality baseline, and friends lift it', () => {
  const p = profileOf();
  // Where a hotel starts: its class and brand, before anything about you (lib/recWeights.ts REC.stay.quality).
  const ikos = stayVerdict(p, { name: 'Ikos Porto Petro', type: 'Hotel', priceFrom: 450 }).score;
  assert.ok(ikos >= 7.3 && ikos <= 7.9, String(ikos));
  // Maya stayed at Casa Delfino and gave it 8.9: it's lifted, but not all the way to her score.
  const casa = scoreStay(ctxOf(p), stayCandidate(placeDetails.crete.stays.find((x) => x.name === 'Casa Delfino'), 'crete'));
  // (Maya scores most places 9+, so her 8.9 is a gentle lift.)
  assert.ok(casa.score >= casa.start + 0.15 && casa.score < 8.9, `${casa.start} → ${casa.score}`);
  assert.match(casa.reason, /Maya/);
});

test('loves Ikos and Four Seasons, luxury but sensibly priced: good luxury hotels within budget come first', () => {
  const p = profileOf(prefs({ brands: ['ikos', 'fourseasons'], budget: 'luxe' }));
  const top = ranked(p).slice(0, 12);
  for (const s of top) {
    assert.ok(s.tier >= 4, `${s.name} (${s.slug}) is luxury`);
    // A luxury budget stretches where everything costs more (the Maldives, Bora Bora), never in Lisbon.
    const top = 600 * priceScale(typicalPrice(s.slug)) * 1.1;
    assert.ok(s.priceFrom >= 250 && s.priceFrom <= top, `${s.name} (£${s.priceFrom}) is within about £300–600 for ${s.slug} (up to £${Math.round(top)})`);
  }
  // The brands you love lead.
  assert.ok(ranked(p).slice(0, 4).every((s) => /ikos|four seasons/i.test(s.name)), ranked(p).slice(0, 6).map((s) => s.name).join(', '));
  // Friends' favourites don't all read 10.
  assert.ok(ranked(p)[0].score < 10);
  // Crete: a luxury resort, not a town-house hotel.
  assert.ok(['Blue Palace Elounda', 'Domes of Elounda', 'Daios Cove'].includes(ranked(p, 'crete')[0].name), ranked(p, 'crete')[0].name);
  // Mallorca and Marbella put their Ikos first.
  assert.equal(ranked(p, 'mallorca')[0].name, 'Ikos Porto Petro', ranked(p, 'mallorca').map((s) => s.name).join(', '));
  assert.equal(ranked(p, 'marbella')[0].name, 'Ikos Andalusia', ranked(p, 'marbella').map((s) => s.name).join(', '));
  const ikos = ranked(p, 'mallorca').find((s) => s.name === 'Ikos Porto Petro');
  assert.equal(ikos.reason, 'Ikos, a brand you love');
  assert.ok(ikos.score >= 9, String(ikos.score));
});

test('too expensive or too basic counts against it, and says so', () => {
  const p = profileOf(prefs({ brands: ['ikos', 'fourseasons'], budget: 'luxe' }));
  const maldives = ranked(p, 'maldives');
  const soneva = maldives.find((s) => s.name === 'Soneva Jani');
  assert.ok(soneva.parts.some((x) => /Over your budget/.test(x.label) && x.value < 0), JSON.stringify(soneva.parts));
  assert.ok(soneva.score < 9, `a friend's 9.6 at £1,800 a night, over a £300–600 budget, drops (${soneva.score})`);
  // …but the Four Seasons, a brand you love, stays near the top at twice your budget: price counts, it doesn't exclude.
  assert.ok(maldives.slice(0, 2).some((s) => /Four Seasons/.test(s.name)), maldives.slice(0, 3).map((s) => s.name).join(', '));
  // A friend's £95 flat in Lisbon sits below the Four Seasons for this person.
  const lisbon = ranked(p, 'lisbon');
  assert.ok(lisbon.findIndex((s) => s.name === 'Four Seasons Hotel Ritz Lisbon') < lisbon.findIndex((s) => s.name === 'Casa Alfama'));
});

test('a value traveller sees good-value stays first', () => {
  const p = profileOf(prefs({ budget: 'value' }));
  // Good value for where it is: never dearer than the place's usual price.
  const top = ranked(p).slice(0, 10);
  for (const s of top) assert.ok(s.priceFrom <= typicalPrice(s.slug), `${s.name} £${s.priceFrom} (usual £${typicalPrice(s.slug)} in ${s.slug})`);
  // In one place, the cheaper stays come before the dearest.
  const crete = ranked(p, 'crete');
  const half = (xs) => xs.reduce((a, s) => a + s.priceFrom, 0) / xs.length;
  assert.ok(half(crete.slice(0, 3)) < half(crete.slice(-3)), crete.map((s) => `${s.name} £${s.priceFrom}`).join(', '));
});

test('hotels you loved teach your taste: a 9.5 at Ikos Dassia lifts other Ikos resorts', () => {
  const before = profileOf();
  const after = profileOf({ kind: 'hotel', name: 'Ikos Dassia', type: 'Hotel', priceFrom: 380, weight: 1 });
  const stay = { name: 'Ikos Porto Petro', type: 'Hotel', priceFrom: 450 };
  const v = stayVerdict(after, stay);
  assert.ok(v.score > stayVerdict(before, stay).score + 1, String(v.score));
  assert.equal(v.reason, 'Because you loved Ikos Dassia');
});

test('a hotel like a brand you love says so', () => {
  const v = stayVerdict(profileOf(prefs({ brands: ['ikos'] })), { name: 'Daios Cove', type: 'Hotel', priceFrom: 380 });
  assert.equal(v.reason, 'Like Ikos, which you love');
  assert.ok(v.score >= 8, String(v.score));
});
