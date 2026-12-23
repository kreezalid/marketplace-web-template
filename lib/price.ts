import type { CatalogListing } from '@kreezalid/sdk/front';
import { formatMoney } from './money.ts';

type Priced = Pick<CatalogListing, 'currency' | 'original_price' | 'price' | 'price_with_currency'>;

/**
 * The price of a listing, written with the conventions of the page's language as every other
 * amount of the site is, or its free label. The API's own `price_with_currency` follows the
 * marketplace's language: only the free label is read from it.
 */
export function price(listing: Priced, locale: string): string {
  return Number(listing.price) > 0 ? formatMoney(listing.price, listing.currency, locale) : (listing.price_with_currency ?? '');
}

/** The price before discount, or null when the listing has none. */
export function originalPrice(listing: Priced, locale: string): string | null {
  return Number(listing.price) > 0 && Number(listing.original_price) > 0
    ? formatMoney(listing.original_price, listing.currency, locale)
    : null;
}
