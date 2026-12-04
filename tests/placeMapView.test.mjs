import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countryExtent, placeMapView } from '../src/lib/placeMapView.ts';

const inside = (v, p) => p.x >= v.x && p.x <= v.x + v.w && p.y >= v.y && p.y <= v.y + v.h;

test('a town is zoomed in, its pin in the upper part of the view', () => {
  for (const [place, country] of [['Banff', 'Canada'], ['Hydra', 'Greece'], ['Kyoto', 'Japan'], ['Cape Town', 'South Africa']]) {
    const { view, pin, whole } = placeMapView({ place, country }, 1.05);
    assert.ok(pin && inside(view, pin), place);
    assert.equal(whole, false);
    assert.ok(view.w <= 30, `${place} is zoomed in`);
    assert.ok((pin.y - view.y) / view.h < 0.5, `${place} pin above the name`);
    assert.ok(Math.abs(view.w / view.h - 1.05) < 0.01);
  }
});

test('a country on its own shows the whole country', () => {
  const canada = placeMapView({ place: 'Canada', country: 'Canada' }, 1.05);
  assert.equal(canada.whole, true);
  assert.ok(canada.view.w > 60, 'Canada is big');
  const malta = placeMapView({ place: 'Malta' }, 1.05);
  assert.ok(malta.view.w < 15, 'Malta is small');
  const italy = placeMapView({ place: 'Italy' }, 1.6);
  assert.ok(italy.view.w > 12 && italy.view.w < 40);
  for (const c of ['Canada', 'Italy', 'Japan', 'Sri Lanka', 'United States', 'UK']) {
    const { view, pin } = placeMapView({ place: c }, 1.2);
    assert.ok(pin && inside(view, pin), c);
  }
});

test('extents and unknown places', () => {
  assert.ok(countryExtent('United States'));
  assert.ok(countryExtent('Sri Lanka'));
  assert.equal(countryExtent('Narnia'), null);
  const nowhere = placeMapView({ place: "Grandma's house", country: '' }, 1.5);
  assert.equal(nowhere.pin, null);
  assert.equal(nowhere.view.w, 360);
});
