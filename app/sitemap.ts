import type { Category } from '@kreezalid/sdk/front';
import type { MetadataRoute } from 'next';
import { catalogClient } from '@/lib/kreezalid';
import { siteUrl } from '@/lib/config';
import { defaultLocale, locales } from '@/lib/i18n';
import { paths } from '@/lib/paths';

// Built on request, from the catalog responses Next.js keeps in its cache: at build time
// the marketplace may not be reachable, and a Docker image gets its address when it starts.
export const dynamic = 'force-dynamic';

// A sitemap holds 50,000 addresses at most; past this many listings, split it with
// generateSitemaps().
const MAX_LISTINGS = 10_000;

function entry(path: (locale: (typeof locales)[number]) => string, lastModified?: string): MetadataRoute.Sitemap {
  const base = siteUrl();
  const languages = Object.fromEntries(locales.map((locale) => [locale, `${base}${path(locale)}`]));
  return locales.map((locale) => ({
    url: `${base}${path(locale)}`,
    lastModified,
    alternates: { languages },
  }));
}

function flatten(categories: Category[]): Category[] {
  return categories.flatMap((category) => [category, ...flatten(category.children ?? [])]);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const client = catalogClient(defaultLocale);
  const categories = flatten(await client.categories.list());

  const listings = [];
  for (let page = 1; listings.length < MAX_LISTINGS; page++) {
    const result = await client.catalog.search({ page, limit: 100 });
    listings.push(...result.listings);
    if (!result.pagination?.nextPage) {
      break;
    }
  }
  const sellers = new Map(
    listings.map((listing) => listing.owner).filter((owner) => owner?.key).map((owner) => [owner?.key, owner]),
  );

  return [
    ...entry((locale) => paths.home(locale)),
    ...categories.flatMap((category) => entry((locale) => paths.category(locale, category))),
    ...listings.flatMap((listing) => entry((locale) => paths.listing(locale, listing), listing.date_online ?? undefined)),
    ...[...sellers.values()].flatMap((seller) => entry((locale) => paths.seller(locale, seller ?? {}))),
  ];
}
