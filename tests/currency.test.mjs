// Restaurant price levels in the user's currency (owner, 1 Dec 2026). Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { currencySymbolFor, priceLevelText } from '../src/lib/currency.ts';
import { placeDetails } from '../src/lib/placeDetails.ts';

test('the symbol follows the phone region', () => {
  assert.equal(currencySymbolFor('en-GB'), '£');
  assert.equal(currencySymbolFor('en-US'), '$');
  assert.equal(currencySymbolFor('fr-FR'), '€');
  assert.equal(currencySymbolFor('de_DE'), '€');
  assert.equal(currencySymbolFor('zh-Hans-CN'), '¥');
  assert.equal(currencySymbolFor('en'), '£');
  assert.equal(currencySymbolFor(null), '£');
});

test('levels are drawn in that symbol, never hard-coded pounds', () => {
  assert.equal(priceLevelText(2, '$'), '$$');
  assert.equal(priceLevelText(4, '€'), '€€€€');
  assert.equal(priceLevelText(null, '$'), null);
});

test('every restaurant stores a level from 1 to 4 (or none), not a symbol', () => {
  for (const [slug, d] of Object.entries(placeDetails)) {
    for (const e of d.eats) {
      assert.ok(!('price' in e), `${slug}: ${e.name} still has a written price`);
      assert.ok(e.priceLevel === null || [1, 2, 3, 4].includes(e.priceLevel), `${slug}: ${e.name}`);
    }
  }
});
