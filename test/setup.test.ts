import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { errorMessageKey } from '../lib/form-errors.ts';
import { checkSetup } from '../lib/setup.ts';

const env = { ...process.env };
afterEach(() => {
  process.env = { ...env };
});

function answer(status: number, body: unknown): typeof fetch {
  return async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}
const catalog = answer(200, { listings: [], pagination: { totalResultsCount: 3 } });
const states = (checks: { title: string; state: string }[]) => Object.fromEntries(checks.map(({ title, state }) => [title, state]));

function configure(values: Record<string, string>) {
  for (const name of ['KREEZALID_MARKETPLACE_URL', 'KREEZALID_STOREFRONT_KEY', 'KREEZALID_SERVER_SECRET', 'KREEZALID_SIGNUP_GROUP_ID']) {
    delete process.env[name];
  }
  Object.assign(process.env, values);
}

test('asks for the address of the marketplace first', async () => {
  configure({});
  assert.deepEqual(states(await checkSetup(catalog)), { Marketplace: 'missing' });
});

test('on a new marketplace, the catalog is ready and the storefront key missing', async () => {
  configure({ KREEZALID_MARKETPLACE_URL: 'https://acme.mykreezalid.com' });
  const checks = await checkSetup(catalog);
  assert.match(checks[0]?.detail ?? '', /3 listing/);
  assert.deepEqual(states(checks), {
    Catalog: 'ok',
    'Members, cart and orders': 'missing',
    'Server secret': 'optional',
    'Member group': 'optional',
    'Card payment': 'optional',
  });
});

test('says why the marketplace refuses the key', async () => {
  configure({ KREEZALID_MARKETPLACE_URL: 'https://acme.mykreezalid.com', KREEZALID_STOREFRONT_KEY: 'sfk_x' });
  const [check] = await checkSetup(answer(403, { code: 403, status: 'error', message: 'No', error: 'external_access_disabled' }));
  assert.equal(check?.state, 'missing');
  assert.match(check?.detail ?? '', /does not open its Front API/);
});

test('tells the visitor that accounts are not open, whatever the cause', () => {
  for (const code of ['storefront_key_missing', 'external_access_disabled', 'invalid_storefront_key']) {
    assert.equal(errorMessageKey(code), 'formErrors.not_connected');
  }
});
