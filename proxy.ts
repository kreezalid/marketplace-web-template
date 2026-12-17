import { type NextRequest, NextResponse } from 'next/server';
import { visitorIp } from './lib/config.ts';
import { isLocale, type Locale, negotiateLocale, PATHNAME_HEADER } from './lib/i18n.ts';
import { cookieOptions, type CookieJar, frontClient, SESSION_COOKIE } from './lib/session.ts';

/** Seconds before its expiry when the member's access token is renewed. */
const RENEW_BEFORE = 120;

/**
 * Renews the member's tokens when the access token is about to expire. A page rendered on
 * the server cannot set a cookie, so the renewal happens here, before it renders: the new
 * tokens go to the browser with the response, and to the page with the request.
 *
 * @returns The new value of the session cookie, null to delete it, undefined to leave it.
 */
async function renewSession(request: NextRequest, locale: Locale): Promise<string | null | undefined> {
  if (!request.cookies.has(SESSION_COOKIE)) {
    return undefined;
  }
  let written: string | null | undefined;
  const jar: CookieJar = {
    get: (name) => request.cookies.get(name),
    set: (name, value) => {
      if (name === SESSION_COOKIE) {
        written = value;
      }
    },
    delete: (name) => {
      if (name === SESSION_COOKIE) {
        written = null;
      }
    },
  };
  const front = frontClient(locale, jar, true, visitorIp((name) => request.headers.get(name)));
  const expiresAt = await front.sessionExpiresAt();
  if (expiresAt !== null && expiresAt - Date.now() / 1000 < RENEW_BEFORE) {
    try {
      // False when the refresh token was refused: the store then deletes the cookie.
      await front.renewSession();
    } catch {
      // The marketplace did not answer: keep the session, the next request tries again.
    }
  }
  return written;
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const first = pathname.split('/')[1];

  if (!isLocale(first)) {
    // The query goes along: the account emails link to `/reset-password?token=…`.
    const url = request.nextUrl.clone();
    url.pathname = `/${negotiateLocale(request.headers.get('accept-language'))}${pathname === '/' ? '' : pathname}`;
    return NextResponse.redirect(url);
  }

  const session = await renewSession(request, first);
  if (session === null) {
    request.cookies.delete(SESSION_COOKIE);
  } else if (session !== undefined) {
    request.cookies.set(SESSION_COOKIE, session);
  }

  const headers = new Headers(request.headers);
  headers.set(PATHNAME_HEADER, pathname);
  const response = NextResponse.next({ request: { headers } });
  if (session === null) {
    response.cookies.delete(SESSION_COOKIE);
  } else if (session !== undefined) {
    response.cookies.set(SESSION_COOKIE, session, cookieOptions());
  }
  return response;
}

export const config = {
  // Everything but Next.js's own files, the sitemap, robots.txt and files with an extension.
  matcher: ['/((?!_next/|api/|sitemap.xml|robots.txt|.*\\..*).*)'],
};
