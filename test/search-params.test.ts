import assert from 'node:assert/strict';
import { test } from 'node:test';
import { href, isNarrowed, parseSearchParams, toCatalogQuery, toSearchParams } from '../lib/search-params.ts';

test('reads the fields of the filter form', () => {
  const state = parseSearchParams({
    q: ' bowl ',
    page: '3',
    price_min: '10',
    price_max: '49,90',
    'a.scent': ['rose', 'lavender'],
    'a.year.min': '2015',
    'a.year.max': '2020',
    'a.first_hand.is': '1',
    sort: 'price-asc',
  });
  assert.deepEqual(state, {
    q: 'bowl',
    sort: 'price-asc',
    page: 3,
    priceMin: 10,
    priceMax: 49.9,
    orderType: undefined,
    lists: { scent: ['rose', 'lavender'] },
    ranges: { year: { min: 2015, max: 2020 } },
    toggles: { first_hand: '1' },
  });
});

test('ignores empty fields and values it cannot use', () => {
  const state = parseSearchParams({
    q: '',
    page: '-2',
    price_min: 'cheap',
    order_type: '',
    'a.scent': '',
    'a.bad alias': 'x',
    'a.first_hand.is': '',
    'a.year.min': '-5',
    other: 'x',
  });
  assert.deepEqual(state, { q: undefined, sort: undefined, page: 1, priceMin: undefined, priceMax: undefined, orderType: undefined, lists: {}, ranges: {}, toggles: {} });
  assert.equal(isNarrowed(state), false);
});

test('caps the page number', () => {
  assert.equal(parseSearchParams({ page: '999999' }).page, 500);
});

test('turns a state into the API query', () => {
  const state = parseSearchParams({ q: 'mug', 'a.scent': 'rose,mint', 'a.year.min': '2015', 'a.first_hand.is': '0', order_type: 'rental' });
  assert.deepEqual(toCatalogQuery(state, { category_id: 57150 }), {
    category_id: 57150,
    q: 'mug',
    sort: undefined,
    page: 1,
    price_min: undefined,
    price_max: undefined,
    order_type: 'rental',
    attributes: { scent: 'rose,mint', year: { min: 2015 }, first_hand: '0' },
  });
  assert.equal(toCatalogQuery(parseSearchParams({})).attributes, undefined);
});

test('writes the query string back in a stable order, page 1 left out', () => {
  const state = parseSearchParams({ sort: 'new', 'a.scent': ['rose'], q: 'mug', page: '1', 'a.first_hand.is': '1' });
  assert.equal(toSearchParams(state).toString(), 'q=mug&a.scent=rose&a.first_hand.is=1&sort=new');
  assert.equal(href('/en/search', { ...state, page: 2 }), '/en/search?q=mug&a.scent=rose&a.first_hand.is=1&sort=new&page=2');
  assert.equal(href('/en/search', parseSearchParams({})), '/en/search');
  assert.deepEqual(parseSearchParams(Object.fromEntries(toSearchParams(state))), state);
});
