import { FrontClient, NotFoundError } from '@kreezalid/sdk/front';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { CATALOG_REVALIDATE, marketplaceUrl, storefrontHeaders } from './config.ts';
import type { Locale } from './i18n.ts';

// Every catalog read is the same for all visitors, so Next.js keeps the response for
// CATALOG_REVALIDATE seconds and serves the next visitors from its cache.
const cachedFetch: typeof fetch = (input, init) =>
  fetch(input, init?.method === undefined || init.method === 'GET' ? { ...init, next: { revalidate: CATALOG_REVALIDATE } } : init);

/** A client for the public catalog: no member, no token. */
export const catalogClient = cache(
  (locale: Locale) =>
    new FrontClient({
      baseUrl: marketplaceUrl(),
      fetch: cachedFetch,
      headers: { 'Accept-Language': locale, ...storefrontHeaders() },
    }),
);

/** Runs a read and turns the API's 404 into the page's. */
export async function orNotFound<T>(read: Promise<T>): Promise<T> {
  try {
    return await read;
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }
}
