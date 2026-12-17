import { defaultLocale, type Locale, locales } from './i18n.ts';

/**
 * Canonical URL and `hreflang` links of a page that exists in every locale. `path` is the
 * part after the locale: `/listings/12-bowl`, or `''` for the home page. Relative URLs are
 * made absolute by `metadataBase` in the layout.
 */
export function localeAlternates(locale: Locale, path: string, query = '') {
  const suffix = query === '' ? '' : `?${query}`;
  const languages: Record<string, string> = {};
  for (const other of locales) {
    languages[other] = `/${other}${path}${suffix}`;
  }
  languages['x-default'] = `/${defaultLocale}${path}${suffix}`;
  return { canonical: `/${locale}${path}${suffix}`, languages };
}
