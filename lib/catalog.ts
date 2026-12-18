import type { CatalogSearchQuery, Category } from '@kreezalid/sdk/front';
import { cache } from 'react';
import type { Locale } from './i18n.ts';
import { catalogClient, orNotFound } from './kreezalid.ts';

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

export const getSellerReviews = cache(async (locale: Locale, key: string) =>
  catalogClient(locale).reviews.listForUser(key, { as: 'vendor', limit: REVIEWS_READ }),
);
