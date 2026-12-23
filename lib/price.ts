import type { CatalogListing } from '@kreezalid/sdk/front';
import { toParagraphs } from './text.ts';

type Priced = Pick<CatalogListing, 'formatted_price' | 'original_price' | 'price_with_currency'>;

/**
 * The price of a listing as plain text, or its free label. The price unit and the price
 * before discount are not in it: `formatted_price` has them, as HTML made for the hosted
 * storefront.
 */
export function price(listing: Priced): string {
  return listing.price_with_currency ?? '';
}

/**
 * The price before discount, in the marketplace's own currency format, or null. The API
 * formats it inside `formatted_price` only; `original_price` is a bare number.
 */
export function originalPrice(listing: Priced): string | null {
  if (!Number(listing.original_price)) {
    return null;
  }
  const markup = /<span class="listing-original-price">(.*?)<\/span>/.exec(listing.formatted_price ?? '');
  return markup ? (toParagraphs(markup[1])[0] ?? null) : null;
}
