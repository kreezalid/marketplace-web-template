import { type NextRequest, NextResponse } from 'next/server';
import { isLocale, negotiateLocale, PATHNAME_HEADER } from './lib/i18n.ts';

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const first = pathname.split('/')[1];

  if (!isLocale(first)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${negotiateLocale(request.headers.get('accept-language'))}${pathname === '/' ? '' : pathname}`;
    return NextResponse.redirect(url);
  }

  const headers = new Headers(request.headers);
  headers.set(PATHNAME_HEADER, pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Everything but Next.js's own files, the sitemap, robots.txt and files with an extension.
  matcher: ['/((?!_next/|api/|sitemap.xml|robots.txt|.*\\..*).*)'],
};
