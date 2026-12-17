import assert from 'node:assert/strict';
import { test } from 'node:test';
import { errorMessageKey, single } from '../lib/form-errors.ts';
import { formatMoney } from '../lib/money.ts';
import { formState } from '../lib/page-messages.ts';

test('turns the API\'s codes into the messages of the forms', () => {
  assert.equal(errorMessageKey('invalid_credentials'), 'formErrors.invalid_credentials');
  assert.equal(errorMessageKey('already_used'), 'formErrors.already_used');
  assert.equal(errorMessageKey('minLength'), 'formErrors.password');
  assert.equal(errorMessageKey('invalid'), 'formErrors.token');
  assert.equal(errorMessageKey('something_new'), 'formErrors.generic');
  assert.equal(errorMessageKey(undefined), null);
});

test('shows only the notices it knows', () => {
  assert.deepEqual(formState({ notice: 'confirm', next: ['/fr/cart', '/en'] }), { errorKey: null, notice: 'confirm', next: '/fr/cart' });
  assert.equal(formState({ notice: '<script>' }).notice, undefined);
  assert.equal(single(['a', 'b']), 'a');
});

test('writes the cart\'s amounts in the page\'s language, without computing them', () => {
  assert.equal(formatMoney(123.9, 'EUR', 'en'), '€123.90');
  assert.equal(formatMoney('55.90', 'EUR', 'fr').replace(/\s/g, ' '), '55,90 €');
  assert.equal(formatMoney(null, 'EUR', 'en'), '');
  assert.equal(formatMoney(7, null, 'en'), '7.00');
});
