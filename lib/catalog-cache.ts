import { CATALOG_MAX_AGE, CATALOG_REVALIDATE } from './config.ts';

/**
 * Names the period of CATALOG_MAX_AGE a request falls in. Next.js makes the headers part of
 * its cache key: a new period asks the API again instead of reusing an older response.
 */
export const PERIOD_HEADER = 'X-Catalog-Period';

/**
 * How a catalog read is cached. Next.js alone would keep a response past its
 * CATALOG_REVALIDATE until someone asks for it, and serve it once more while it fetches the
 * new one: the first visitor of a page nobody opened since yesterday would see yesterday's
 * catalog. The period bounds that age.
 */
export function cachedInit(init: RequestInit | undefined, now: number): RequestInit | undefined {
  if (init?.method !== undefined && init.method !== 'GET') {
    return init;
  }
  const headers = new Headers(init?.headers);
  headers.set(PERIOD_HEADER, String(Math.floor(now / 1000 / CATALOG_MAX_AGE)));
  return { ...init, headers, next: { revalidate: CATALOG_REVALIDATE } } as RequestInit;
}
