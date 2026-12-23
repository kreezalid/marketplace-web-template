import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickupMethodIds, pickupPlace } from '../lib/pickup.ts';

test('gives the address of the listing, with a map', () => {
  assert.deepEqual(pickupPlace({ address: { location: ' 12 rue du Four, 13002 Marseille ' }, city: 'Marseille', lat: '43.2990000', lng: '5.3680000' }), {
    address: '12 rue du Four, 13002 Marseille',
    map: 'https://www.openstreetmap.org/?mlat=43.299&mlon=5.368#map=17/43.299/5.368',
  });
});

test('without a position, the map searches for the address as typed', () => {
  assert.equal(
    pickupPlace({ address: { location: '12 rue du Four, 13002 Marseille' }, lat: null, lng: null })?.map,
    'https://www.openstreetmap.org/search?query=12%20rue%20du%20Four%2C%2013002%20Marseille',
  );
});

test('falls back to the city, without a map, then to nothing', () => {
  assert.deepEqual(pickupPlace({ address: { location: '' }, city: 'Marseille', lat: '43.2965', lng: '5.3698' }), { address: 'Marseille', map: null });
  assert.equal(pickupPlace({ city: null }), null);
});

test('finds the methods collected in person', () => {
  assert.deepEqual(pickupMethodIds({ shipping_methods: [{ id: 1, is_hand_delivery: false }, { id: 2, is_hand_delivery: true }] }), [2]);
  assert.deepEqual(pickupMethodIds({ shipping_methods: null }), []);
});
