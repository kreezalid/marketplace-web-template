import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CatalogListing } from '@kreezalid/sdk/front';
import { initials, sellersOf, shortName } from '../lib/people.ts';

test('names the member in the header', () => {
  assert.equal(shortName({ first_name: ' Alice ', public_name: 'alice.m' }), 'Alice');
  assert.equal(shortName({ first_name: '', public_name: 'alice.m' }), 'alice.m');
  assert.equal(initials('Alice', 'Martin'), 'AM');
  assert.equal(initials('élodie', null), 'É');
  assert.equal(initials(''), '');
});

test('groups listings by seller, and leaves out those without a public seller', () => {
  const listing = (id: number, key: string | null, city = 'Paris') =>
    ({ id, city, owner: key === null ? { public_name: 'Anonymous' } : { key, public_name: key } }) as CatalogListing;
  const previews = sellersOf([listing(1, 'aaa', ''), listing(2, 'bbb'), listing(3, 'aaa'), listing(4, 'aaa'), listing(5, null)], { sellers: 2, each: 2 });
  assert.deepEqual(previews.map((preview) => [preview.seller.key, preview.city, preview.listings.map((item) => item.id)]), [
    ['aaa', null, [1, 3]],
    ['bbb', 'Paris', [2]],
  ]);
});
