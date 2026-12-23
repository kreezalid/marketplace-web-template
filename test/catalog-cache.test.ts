import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cachedInit, PERIOD_HEADER } from '../lib/catalog-cache.ts';
import { CATALOG_MAX_AGE, CATALOG_REVALIDATE } from '../lib/config.ts';

const period = (now: number) => new Headers(cachedInit({ method: 'GET' }, now)?.headers).get(PERIOD_HEADER);

test('shares a catalog response within a period, and asks again in the next one', () => {
  const start = CATALOG_MAX_AGE * 1000 * 100;
  assert.equal(period(start), period(start + CATALOG_MAX_AGE * 1000 - 1));
  assert.notEqual(period(start), period(start + CATALOG_MAX_AGE * 1000));
});

test('keeps the request\'s own headers', () => {
  const init = cachedInit({ headers: { 'Accept-Language': 'fr' } }, 0) as RequestInit & { next: unknown };
  assert.equal(new Headers(init.headers).get('Accept-Language'), 'fr');
  assert.deepEqual(init.next, { revalidate: CATALOG_REVALIDATE });
});

test('never caches a write', () => {
  const init = { method: 'POST' };
  assert.equal(cachedInit(init, 0), init);
});
