import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { signupGroupId, storefrontOptions, visitorIp } from '../lib/config.ts';
import { type CookieJar, cookieOptions, cookieTokenStore, SESSION_COOKIE } from '../lib/token-store.ts';

function jar(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  const writes: { name: string; value: string | null; options?: unknown }[] = [];
  const cookies: CookieJar = {
    get: (name) => (values.has(name) ? { value: values.get(name) as string } : undefined),
    set: (name, value, options) => {
      values.set(name, value);
      writes.push({ name, value, options });
    },
    delete: (name) => {
      values.delete(name);
      writes.push({ name, value: null });
    },
  };
  return { cookies, writes };
}

const env = { ...process.env };
afterEach(() => {
  process.env = { ...env };
});

test('keeps the tokens in an httpOnly cookie, and reads back what it wrote', () => {
  const { cookies, writes } = jar();
  const store = cookieTokenStore(cookies, true);
  store.set('{"token":"t","refresh_token":"frt_x"}');
  assert.equal(store.get(), '{"token":"t","refresh_token":"frt_x"}');
  assert.equal(writes[0]?.name, SESSION_COOKIE);
  assert.equal((writes[0]?.options as { httpOnly: boolean }).httpOnly, true);
  assert.equal(cookieOptions().sameSite, 'lax');
  store.clear();
  assert.equal(store.get(), null);
});

test('only reads where the page cannot set a cookie', () => {
  const { cookies, writes } = jar({ [SESSION_COOKIE]: 'old' });
  const store = cookieTokenStore(cookies, false);
  store.set('new');
  assert.equal(store.get(), 'new', 'the rest of the request sees the new tokens');
  assert.equal(writes.length, 0);
});

test('sends the server secret only with the storefront key', () => {
  process.env.KREEZALID_SERVER_SECRET = 'sfs_secret';
  delete process.env.KREEZALID_STOREFRONT_KEY;
  assert.deepEqual(storefrontOptions(), {});
  process.env.KREEZALID_STOREFRONT_KEY = 'sfk_key';
  assert.deepEqual(storefrontOptions(), { storefrontKey: 'sfk_key', serverSecret: 'sfs_secret' });
});

test('believes a visitor address only from a header a trusted proxy writes', () => {
  const headers = new Headers({ 'x-forwarded-for': '198.51.100.7, 10.0.0.1', 'x-real-ip': '203.0.113.5' });
  delete process.env.VERCEL;
  delete process.env.VISITOR_IP_HEADER;
  assert.equal(visitorIp((name) => headers.get(name)), undefined);
  process.env.VERCEL = '1';
  assert.equal(visitorIp((name) => headers.get(name)), '198.51.100.7');
  process.env.VISITOR_IP_HEADER = 'x-real-ip';
  assert.equal(visitorIp((name) => headers.get(name)), '203.0.113.5');
});

test('puts new members in the group of the settings, if any', () => {
  delete process.env.KREEZALID_SIGNUP_GROUP_ID;
  assert.equal(signupGroupId(), undefined);
  process.env.KREEZALID_SIGNUP_GROUP_ID = ' 12 ';
  assert.equal(signupGroupId(), 12);
  process.env.KREEZALID_SIGNUP_GROUP_ID = 'buyers';
  assert.throws(() => signupGroupId(), /KREEZALID_SIGNUP_GROUP_ID/);
});
