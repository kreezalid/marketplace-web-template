import type { TokenStore } from '@kreezalid/sdk/front';

// The member's session and their cart live in two cookies of this site. Both are `httpOnly`:
// the page's scripts cannot read them, so a script injected into a page cannot steal them.

/** The member's tokens, as the SDK keeps them. */
export const SESSION_COOKIE = 'kz_session';
/** The key of the visitor's cart: whoever holds it can use the cart, so it stays on the server. */
export const CART_COOKIE = 'kz_cart';
/** 30 days: the lifetime of a refresh token. */
export const COOKIE_MAX_AGE = 30 * 24 * 60 * 60;

export function cookieOptions() {
  return {
    httpOnly: true,
    // Browsers accept a secure cookie on http://localhost, not on another plain-HTTP address.
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: COOKIE_MAX_AGE,
  };
}

/** What both Next.js's `cookies()` and a request's or response's cookies offer. */
export interface CookieJar {
  get(name: string): { value: string } | undefined;
  set(name: string, value: string, options?: ReturnType<typeof cookieOptions>): unknown;
  delete(name: string): unknown;
}

/**
 * The SDK's token store over this site's session cookie. A page rendered on the server
 * cannot set cookies: there the store only reads (`writable` false), and the tokens are
 * renewed beforehand by `proxy.ts`. Server Actions and the proxy write.
 */
export function cookieTokenStore(jar: CookieJar, writable: boolean): TokenStore {
  // After a sign-in or a renewal in this request, the store answers with the new value.
  let changed: { value: string | null } | null = null;
  return {
    get: () => (changed !== null ? changed.value : (jar.get(SESSION_COOKIE)?.value ?? null)),
    set: (value) => {
      changed = { value };
      if (writable) {
        jar.set(SESSION_COOKIE, value, cookieOptions());
      }
    },
    clear: () => {
      changed = { value: null };
      if (writable) {
        jar.delete(SESSION_COOKIE);
      }
    },
  };
}
