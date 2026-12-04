// Five realistic test users (and nobody), in the engine's terms: shared by tests/recEngine.test.mjs. Mirrors
// lib/taste.tsx loadSignals (trips, where you stayed, Want to go, first-time setup, Hotels you love).
import { featuresForPlace, featuresForSlug } from '../src/lib/placeFeatures.ts';
import { eatText, relPriceOf } from '../src/lib/recData.ts';

export function signalsFor(u) {
  const out = [];
  const lovedEats = [];
  for (const t of u.trips ?? []) {
    out.push({ kind: 'trip', place: featuresForPlace({ name: t.place, country: t.country }), score: t.score, month: t.month, nights: t.nights ?? 7, companions: t.who, stay: t.stay && t.stay.score != null ? { type: t.stay.type ?? 'Hotel', score: t.stay.score } : null });
    if (t.stay) {
      const w = t.stay.score != null ? Math.max(-1, Math.min(1, (t.stay.score - 6.5) / 3)) : t.stay.back && t.score >= 8.5 ? 0.85 : t.score >= 8.5 ? 0.5 : 0.2;
      const { relPrice, known } = relPriceOf(t.stay.name);
      out.push({ kind: 'hotel', name: t.stay.name, type: t.stay.type ?? 'Hotel', priceFrom: known?.priceFrom ?? null, city: known?.city ?? false, styles: known?.styles, tier: known?.tier, relPrice, score: t.stay.score, weight: w });
    }
    if (t.score >= 8) for (const name of t.eats ?? []) lovedEats.push({ name, ...eatText(name) });
  }
  for (const slug of u.wish ?? []) out.push({ kind: 'save', place: featuresForSlug(slug), wish: true, savedAt: '2026-11-01' });
  if (u.setup?.types?.length) out.push({ kind: 'interest', tags: Object.fromEntries(u.setup.types.map((t) => [t, 1])), label: 'setup' });
  (u.setup?.been ?? []).forEach((slug, i) => out.push({ kind: 'trip', place: featuresForSlug(slug), score: 8.5, month: '2025-12', nights: null, companions: i === 0 ? u.setup.who : null, told: true }));
  if (u.prefs) {
    out.push({ kind: 'hotelPrefs', prefs: { brands: [], styles: [], budget: null, ...u.prefs } });
    if (u.prefs.budget === 'luxe' || u.prefs.budget === 'splurge') out.push({ kind: 'interest', tags: { luxury: u.prefs.budget === 'splurge' ? 0.8 : 0.5 }, label: 'Hotels you love' });
  }
  for (const h of u.loved ?? []) {
    const { relPrice, known } = relPriceOf(h);
    out.push({ kind: 'hotel', name: h, type: known?.type ?? 'Hotel', priceFrom: known?.priceFrom ?? null, city: known?.city ?? false, styles: known?.styles, tier: known?.tier, relPrice, weight: 1, loved: true });
  }
  return { signals: out, eats: { loved: lovedEats, saved: [] } };
}

const T = (place, country, month, score, who, stay, eats) => ({ place, country, month, score, who, stay, eats });
export const USERS = [
  { id: 'lou', name: 'Lou: luxury family traveller, loves Four Seasons',
    trips: [T('Orlando', 'United States', '2025-04', 9.4, 'family', { name: 'Four Seasons Orlando', score: 9.6, back: true }), T('Dubai', 'United Arab Emirates', '2024-12', 8.6, 'family', { name: 'Jumeirah Al Qasr', score: 8.5 }), T('Mauritius', 'Mauritius', '2025-10', 9.1, 'partner', { name: 'LUX* Le Morne', score: 8.8 })],
    loved: ['Four Seasons Orlando'], prefs: { brands: ['fourseasons', 'ikos'], budget: 'luxe' }, wish: ['borabora', 'seychelles'] },
  { id: 'sam', name: 'Sam: boutique city breaks as a couple',
    trips: [T('Lisbon', 'Portugal', '2026-04', 9.1, 'partner', { name: 'Memmo Alfama', score: 9.2 }), T('Copenhagen', 'Denmark', '2025-09', 8.9, 'partner', { name: 'Hotel Sanders', score: 9.0 }), T('Paris', 'France', '2025-03', 8.4, 'partner'), T('Mykonos', 'Greece', '2026-07', 9.3, 'partner', { name: 'Cavo Tagoo', score: 9.5 }), T('Rome', 'Italy', '2024-10', 8.8, 'partner')],
    prefs: { budget: 'mid', styles: ['boutique', 'design'] }, wish: ['kyoto', 'porto'] },
  { id: 'hendersons', name: 'The Hendersons: family on a budget',
    trips: [T('Crete', 'Greece', '2026-08', 8.8, 'family', { name: 'Iberostar Creta Marine', score: 8.4 }), T('Lanzarote', 'Spain', '2025-10', 8.6, 'family', { name: 'Princesa Yaiza Suite Hotel Resort', score: 8.7 }), T('Algarve', 'Portugal', '2025-07', 8.2, 'family'), T('Orlando', 'United States', '2024-04', 9.0, 'family')],
    prefs: { budget: 'value', styles: ['allinclusive', 'family'] }, wish: ['tenerife', 'mallorca', 'menorca'] },
  { id: 'jo', name: 'Jo: skier and walker, goes with friends',
    trips: [T("Val d'Isère", 'France', '2026-02', 9.4, 'friends', { name: 'Hotel Avancher', score: 8.6 }), T('Verbier', 'Switzerland', '2025-03', 9.0, 'friends'), T('Zermatt', 'Switzerland', '2025-08', 8.9, 'friends'), T('Madeira', 'Portugal', '2024-05', 8.7, 'friends'), T('Ibiza', 'Spain', '2024-07', 6.0, 'friends')],
    wish: ['chamonix', 'lakelouise'] },
  { id: 'newbie', name: 'Ana: brand new, only did setup (beaches + food, as a couple, been to Santorini)',
    setup: { types: ['beach', 'food'], who: 'partner', been: ['santorini'] } },
  { id: 'empty', name: '(nobody: no signals at all)' },
];
