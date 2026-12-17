import assert from 'node:assert/strict';
import { test } from 'node:test';
import { negotiateLocale, translate } from '../lib/i18n.ts';

test('picks the preferred supported language, regions ignored', () => {
  assert.equal(negotiateLocale('fr-CH, fr;q=0.9, en;q=0.8'), 'fr');
  assert.equal(negotiateLocale('de-AT'), 'de');
  assert.equal(negotiateLocale('it, es;q=0.5, en;q=0.4'), 'es');
});

test('weights win over order, order breaks ties', () => {
  assert.equal(negotiateLocale('en;q=0.3, de;q=0.9'), 'de');
  assert.equal(negotiateLocale('es, fr'), 'es');
});

test('falls back to English', () => {
  assert.equal(negotiateLocale(null), 'en');
  assert.equal(negotiateLocale(''), 'en');
  assert.equal(negotiateLocale('ja, zh;q=0.8'), 'en');
  assert.equal(negotiateLocale('fr;q=0'), 'en');
});

test('fills placeholders and shows a missing key as itself', () => {
  const messages = { search: { results: '{count} results for {q}' } };
  assert.equal(translate(messages, 'search.results', { count: 3, q: 'bowl' }), '3 results for bowl');
  assert.equal(translate(messages, 'search.results', { count: 3 }), '3 results for {q}');
  assert.equal(translate(messages, 'search.missing'), 'search.missing');
  assert.equal(translate(messages, 'search'), 'search');
});
