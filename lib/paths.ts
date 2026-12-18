import type { Locale } from './i18n.ts';

/** `Décoration & Linge` → `decoration-linge`. */
export function slugify(text: string | null | undefined): string {
  return (text ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * The identifier at the start of a path segment such as `476771-speckled-bowl`. The slug
 * after it is for people and search engines; pages redirect a wrong one to the right one.
 */
export function idFromSegment(segment: string): number | null {
  const match = /^(\d{1,15})(?:-|$)/.exec(decodeURIComponent(segment));
  return match ? Number(match[1]) : null;
}

/**
 * The key of a seller's public profile at the start of a path segment such as
 * `a1b2c3d-studio-arca`. Sellers are named by that key, never by their number, which the
 * API does not accept: numbers follow each other, a key cannot be guessed.
 */
export function keyFromSegment(segment: string): string | null {
  const match = /^([0-9a-z]{7})(?:-|$)/.exec(decodeURIComponent(segment).toLowerCase());
  return match?.[1] ?? null;
}

function segment(id: number | string | null | undefined, label: string | null | undefined): string {
  const slug = slugify(label);
  return slug === '' ? String(id) : `${id}-${slug}`;
}

// The slug comes from the title, not from the API's `slug`: a search result is read from
// the search index and a listing from the database, and their slugs can differ, while
// both carry the same title. One slug per title saves a redirect on every click.
export const paths = {
  home: (locale: Locale) => `/${locale}`,
  search: (locale: Locale) => `/${locale}/search`,
  category: (locale: Locale, category: { id?: number; title?: string | null }) =>
    `/${locale}/categories/${segment(category.id, category.title)}`,
  listing: (locale: Locale, listing: { id?: number; title?: string | null }) =>
    `/${locale}/listings/${segment(listing.id, listing.title)}`,
  seller: (locale: Locale, seller: { key?: string | null; public_name?: string | null }) =>
    `/${locale}/sellers/${segment(seller.key, seller.public_name)}`,
  cart: (locale: Locale) => `/${locale}/cart`,
  checkout: (locale: Locale) => `/${locale}/checkout`,
  checkoutComplete: (locale: Locale) => `/${locale}/checkout/complete`,
  account: (locale: Locale) => `/${locale}/account`,
  orders: (locale: Locale) => `/${locale}/account/orders`,
  order: (locale: Locale, id: number) => `/${locale}/account/orders/${id}`,
  signIn: (locale: Locale) => `/${locale}/sign-in`,
  signUp: (locale: Locale) => `/${locale}/sign-up`,
  forgotPassword: (locale: Locale) => `/${locale}/forgot-password`,
  // The two pages the marketplace's account emails link to, once the site's address is set
  // under its storefront key (Settings › API › Front API). The links carry no locale:
  // proxy.ts sends them to the visitor's language.
  resetPassword: (locale: Locale) => `/${locale}/reset-password`,
  activateAccount: (locale: Locale) => `/${locale}/activate-account`,
};

/** The same page in another locale: `/fr/listings/12-bowl` → `/de/listings/12-bowl`. */
export function switchLocale(pathname: string, locale: Locale): string {
  const [, , ...rest] = pathname.split('/');
  return `/${[locale, ...rest].join('/')}`.replace(/\/$/, '') || `/${locale}`;
}
