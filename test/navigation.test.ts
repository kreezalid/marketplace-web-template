import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formLocale, safeNext, withQuery } from '../lib/navigation.ts';

test('keeps a page of this site, with its query', () => {
  assert.equal(safeNext('/fr/cart', '/en'), '/fr/cart');
  assert.equal(safeNext('/de/search?q=vase', '/en'), '/de/search?q=vase');
});

test('refuses anything that could leave the site', () => {
  for (const value of ['https://evil.example/fr', '//evil.example/fr', '/\\evil.example', 'javascript:alert(1)', 'fr/cart', '/xx/cart', '', undefined, 42]) {
    assert.equal(safeNext(value, '/en/account'), '/en/account', String(value));
  }
});

test('adds values to a query, leaving the others', () => {
  assert.equal(withQuery('/en/sign-in?next=%2Fen%2Fcart', { error: 'invalid_credentials' }), '/en/sign-in?next=%2Fen%2Fcart&error=invalid_credentials');
  assert.equal(withQuery('/en/cart', { error: undefined }), '/en/cart');
});

test('reads the locale of a form', () => {
  assert.equal(formLocale('fr', 'en'), 'fr');
  assert.equal(formLocale('it', 'en'), 'en');
  assert.equal(formLocale(null, 'en'), 'en');
});
