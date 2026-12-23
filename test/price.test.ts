import assert from 'node:assert/strict';
import { test } from 'node:test';
import { originalPrice, price } from '../lib/price.ts';

const discounted = {
  formatted_price: '€129.00&nbsp;<span class="price_unit">&nbsp;/ night</span><span class="listing-original-price">1&nbsp;590,00 €</span>',
  original_price: '1590',
  price_with_currency: '€129.00',
};

test('gives the price without the unit or the price before discount, and without markup', () => {
  assert.equal(price(discounted), '€129.00');
  assert.equal(price({ formatted_price: 'Free', original_price: null, price_with_currency: 'Free' }), 'Free');
});

test('gives the price before discount as the marketplace formats it', () => {
  assert.equal(originalPrice(discounted), '1 590,00 €');
});

test('gives no price before discount when the listing has none', () => {
  assert.equal(originalPrice({ formatted_price: '€32.00', original_price: null, price_with_currency: '€32.00' }), null);
  assert.equal(originalPrice({ formatted_price: '€32.00', original_price: '0.00', price_with_currency: '€32.00' }), null);
});
