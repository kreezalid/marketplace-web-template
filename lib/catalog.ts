import { type CatalogSearchQuery, type Category, NotFoundError, type Order, type Review } from '@kreezalid/sdk/front';
import { cache } from 'react';
import type { Locale } from './i18n.ts';
import { catalogClient, orNotFound } from './kreezalid.ts';
import { type PickupPlace, pickupMethodIds, pickupPlace } from './pickup.ts';

/** The API's cap: the rating is computed over the latest reviews, at most this many. */
export const REVIEWS_READ = 100;

// React's cache() shares one call between the layout and the page of a request.

export const getCategories = cache(async (locale: Locale): Promise<Category[]> => catalogClient(locale).categories.list({ locale }));

export const getCategory = cache(async (locale: Locale, id: number) => orNotFound(catalogClient(locale).categories.get(id, { locale })));

export const searchCatalog = cache(async (locale: Locale, query: CatalogSearchQuery) =>
  catalogClient(locale).catalog.search({ ...query, locale }),
);

export const getListing = cache(async (locale: Locale, id: number) => orNotFound(catalogClient(locale).catalog.get(id, { locale })));

export const getSeller = cache(async (locale: Locale, key: string) => orNotFound(catalogClient(locale).directories.get(key)));

/** The reviews of a seller; null on a marketplace that has not turned its reviews on. */
export const getSellerReviews = cache(async (locale: Locale, key: string): Promise<Review[] | null> => {
  try {
    return await catalogClient(locale).reviews.listForUser(key, { as: 'vendor', limit: REVIEWS_READ });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return null;
    }
    throw error;
  }
});

export type OrderPickup = { methodIds: number[]; place: PickupPlace | null };

/**
 * Where an order is collected, for the delivery methods that need no parcel. An order names
 * its method but not whether it is a collection: the listing says it. An order whose listing
 * is no longer online has no answer.
 */
export async function getOrderPickup(locale: Locale, order: Order): Promise<OrderPickup | null> {
  const id = (order.order_items ?? []).find((item) => item.listing_id)?.listing_id;
  if (!id) {
    return null;
  }
  try {
    const listing = await catalogClient(locale).catalog.get(id, { locale });
    return { methodIds: pickupMethodIds(listing), place: pickupPlace(listing) };
  } catch (error) {
    if (error instanceof NotFoundError) {
      return null;
    }
    throw error;
  }
}
