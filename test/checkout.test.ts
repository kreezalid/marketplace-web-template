import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkoutBody, checkoutErrorKey, labelParts, orderIds, orderStatusKey, parseOrderIds, safeHref } from '../lib/checkout.ts';
import { formatDate } from '../lib/dates.ts';

const base = 'https://acme.example.com';

test('keeps the text and the links of the terms label, never its markup', () => {
  assert.deepEqual(labelParts('J&#039;accepte les <a href="/page/cgu" target="_blank">CGU</a>', base), [
    { text: "J'accepte les " },
    { text: 'CGU', href: 'https://acme.example.com/page/cgu' },
  ]);
  assert.deepEqual(labelParts('<strong>I agree</strong> to the <a href=\'https://terms.example.org/t\'>terms</a>.', base), [
    { text: 'I agree to the ' },
    { text: 'terms', href: 'https://terms.example.org/t' },
    { text: '.' },
  ]);
  assert.deepEqual(labelParts('Read <a href="javascript:alert(1)">this</a><script>alert(1)</script>', base), [
    { text: 'Read ' },
    { text: 'this' },
    { text: 'alert(1)' },
  ]);
  assert.deepEqual(labelParts(null, base), []);
});

test('accepts only web addresses for the terms', () => {
  assert.equal(safeHref('/cgu', `${base}/`), 'https://acme.example.com/cgu');
  assert.equal(safeHref('data:text/html,x', base), null);
  assert.equal(safeHref(' JavaScript:alert(1)', base), null);
});

test('reads the buyer\'s answers from the checkout form', () => {
  const form = new FormData();
  form.append('accept_terms', '1');
  form.append('accept_seller_terms', '12');
  form.append('accept_seller_terms', 'x');
  form.append('accept_seller_terms', '14');
  form.append('message', '  Ring twice  ');
  assert.deepEqual(checkoutBody(form), { accept_terms: true, accept_seller_terms: [12, 14], message: 'Ring twice' });
  assert.deepEqual(checkoutBody(new FormData()), {});
});

test('carries the placed orders to the confirmation page, numbers only', () => {
  assert.deepEqual(orderIds([{ id: 7 }, {}, { id: 9 }]), [7, 9]);
  assert.deepEqual(parseOrderIds('7,9,7,abc,-1'), [7, 9]);
  assert.deepEqual(parseOrderIds(['3', '4']), [3, 4]);
  assert.deepEqual(parseOrderIds(undefined), []);
});

test('names each failure of the payment', () => {
  assert.equal(checkoutErrorKey('card_declined'), 'checkout.errors.card_declined');
  assert.equal(checkoutErrorKey('payment_failed'), 'checkout.errors.card_declined');
  assert.equal(checkoutErrorKey('accept_terms'), 'checkout.errors.accept_terms');
  assert.equal(checkoutErrorKey('payment_mismatch'), 'checkout.errors.generic');
  assert.equal(checkoutErrorKey(undefined), 'checkout.errors.generic');
});

test('names the statuses of an order', () => {
  assert.equal(orderStatusKey('new'), 'orders.status.new');
  assert.equal(orderStatusKey('something_else'), 'orders.status.unknown');
  assert.equal(formatDate(Date.UTC(2026, 11, 22, 12) / 1000, 'en'), 'December 22, 2026');
  assert.equal(formatDate(null, 'en'), '');
});
