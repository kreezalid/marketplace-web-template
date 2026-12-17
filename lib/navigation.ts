import { isLocale, type Locale } from './i18n.ts';

/**
 * Where to send the visitor after a form: the `next` path it carried, when it is a page of
 * this site, else `fallback`. Anything else (another site, `//host`, a scheme) is refused,
 * so a link cannot use the sign-in form to send a member elsewhere.
 */
export function safeNext(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return fallback;
  }
  try {
    const url = new URL(value, 'http://localhost');
    if (url.origin !== 'http://localhost' || !isLocale(url.pathname.split('/')[1])) {
      return fallback;
    }
    return `${url.pathname}${url.search}`;
  } catch {
    return fallback;
  }
}

/** A path with `key=value` added to its query: `/en/cart` → `/en/cart?error=shipping`. */
export function withQuery(path: string, values: Record<string, string | undefined>): string {
  const url = new URL(path, 'http://localhost');
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) {
      url.searchParams.set(key, value);
    }
  }
  return `${url.pathname}${url.search}`;
}

/** The locale a form posted, or the default one. */
export function formLocale(value: unknown, fallback: Locale): Locale {
  return typeof value === 'string' && isLocale(value) ? value : fallback;
}
