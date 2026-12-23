import assert from 'node:assert/strict';
import { test } from 'node:test';
import { originalPrice, price } from '../lib/price.ts';

const discounted = { currency: 'EUR', original_price: '1590.00', price: '129.00', price_with_currency: '€129.00' };
const plain = (text: string | null) => text?.replace(/\s/g, ' ');

test('writes the price in the language of the page, not of the marketplace', () => {
  assert.equal(price(discounted, 'en'), '€129.00');
  assert.equal(plain(price(discounted, 'fr')), '129,00 €');
  assert.equal(plain(price(discounted, 'de')), '129,00 €');
});

test('gives the marketplace\'s own label to a free listing', () => {
  assert.equal(price({ currency: 'EUR', original_price: null, price: '0.00', price_with_currency: 'Free' }, 'fr'), 'Free');
  assert.equal(price({ currency: 'EUR', original_price: null, price: null, price_with_currency: 'Free' }, 'fr'), 'Free');
});

test('writes the price before discount the same way', () => {
  assert.equal(originalPrice(discounted, 'en'), '€1,590.00');
  assert.equal(plain(originalPrice(discounted, 'fr')), '1 590,00 €');
});

test('gives no price before discount when the listing has none', () => {
  assert.equal(originalPrice({ ...discounted, original_price: null }, 'fr'), null);
  assert.equal(originalPrice({ ...discounted, original_price: '0.00' }, 'fr'), null);
});
