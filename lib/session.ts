import { FrontClient } from '@kreezalid/sdk/front';
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { marketplaceUrl, storefrontOptions, visitorIp } from './config.ts';
import type { Locale } from './i18n.ts';
import { type CookieJar, cookieTokenStore, SESSION_COOKIE } from './token-store.ts';

export { CART_COOKIE, type CookieJar, cookieOptions, SESSION_COOKIE } from './token-store.ts';

// The cookies themselves are in token-store.ts, apart from Next.js, so that they can be tested.

/** The Front API client of the visitor of this request, with their session when they have one. */
export function frontClient(locale: Locale, jar: CookieJar, writable: boolean, ip: string | undefined): FrontClient {
  return new FrontClient({
    baseUrl: marketplaceUrl(),
    headers: { 'Accept-Language': locale },
    ...storefrontOptions(),
    visitorIp: ip,
    tokenStore: cookieTokenStore(jar, writable),
  });
}

/**
 * The visitor's client in a page (read-only cookies) or in a Server Action (`writable`).
 * Its calls are never cached: they carry a member's token.
 */
export async function memberClient(locale: Locale, { writable = false } = {}): Promise<FrontClient> {
  const [jar, list] = await Promise.all([cookies(), headers()]);
  return frontClient(locale, jar as unknown as CookieJar, writable, visitorIp((name) => list.get(name)));
}

/** Whether this request carries a session: it says nothing of whether the API still accepts it. */
export async function hasSession(): Promise<boolean> {
  return (await cookies()).has(SESSION_COOKIE);
}

/** The signed-in member, once per request; null for a visitor, or when the API ended the session. */
export const getMember = cache(async (locale: Locale) => {
  if (!(await hasSession())) {
    return null;
  }
  try {
    return (await (await memberClient(locale)).auth.me()).user ?? null;
  } catch {
    return null;
  }
});
