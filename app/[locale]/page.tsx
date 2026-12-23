import type { Category } from '@kreezalid/sdk/front';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ApiCall } from '@/components/api-call';
import { ListingGrid } from '@/components/listing-card';
import { getCategories, searchCatalog } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { paths } from '@/lib/paths';
import { sellersOf } from '@/lib/people';
import { localeAlternates } from '@/lib/seo';
import { theme } from '@/theme.config';

const LISTINGS_READ = 24;
const CATEGORIES_SHOWN = 5;

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  return {
    title: { absolute: theme.name },
    description: theme.tagline[locale],
    alternates: localeAlternates(locale, ''),
  };
}

/** The category's own picture, or the cover of its first listing. */
async function withPicture(locale: Locale, category: Category) {
  const picture = category.image ?? (await searchCatalog(locale, { category_id: category.id, limit: 1 })).listings[0]?.cover;
  return { category, picture: picture ?? null };
}

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const t = getTranslator(locale);
  const [tree, { listings }] = await Promise.all([getCategories(locale), searchCatalog(locale, { limit: LISTINGS_READ })]);
  const categories = await Promise.all(tree.slice(0, CATEGORIES_SHOWN).map((category) => withPicture(locale, category)));
  const sellers = sellersOf(listings);
  // One listing per seller, so the pictures of the banner differ.
  const banner = sellers.flatMap((preview) => preview.listings.slice(0, 1)).filter((listing) => listing.cover).slice(0, 3);
  const promises = ['cart', 'charge', 'card'] as const;

  return (
    <div className="space-y-16">
      <section className="grid items-center gap-8 md:grid-cols-2">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">{theme.tagline[locale]}</h1>
          <Link href={paths.search(locale)} className="inline-block rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper hover:bg-accent hover:text-on-accent">
            {t('home.browseAll')}
          </Link>
        </div>
        {banner.length > 0 && (
          <ul className="grid h-80 grid-cols-2 grid-rows-2 gap-3 sm:h-[26rem]">
            {banner.map((listing, index) => (
              <li key={listing.id} className={index === 0 ? 'row-span-2' : banner.length === 2 ? 'row-span-2' : ''}>
                <Link href={paths.listing(locale, listing)} className="group block h-full overflow-hidden rounded-2xl bg-line">
                  <img
                    src={listing.cover as string}
                    alt={listing.title ?? ''}
                    fetchPriority={index === 0 ? 'high' : undefined}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {categories.length > 0 && (
        <section>
          <h2 className="mb-5 text-2xl font-semibold tracking-tight">{t('home.categories')}</h2>
          <ApiCall t={t} http="GET /front_api/v1/categories" sdk={`const categories = await front.categories.list({ locale: '${locale}' });`} />
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map(({ category, picture }) => (
              <li key={category.id}>
                <Link href={paths.category(locale, category)} className="group block">
                  <span className="block aspect-[4/5] overflow-hidden rounded-xl bg-line">
                    {picture && (
                      <img src={picture} alt="" width={300} height={375} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    )}
                  </span>
                  <span className="mt-2 block font-medium group-hover:text-accent">{category.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight">{t('home.selection')}</h2>
          <Link href={paths.search(locale)} className="text-sm text-accent hover:underline">
            {t('home.browseAll')}
          </Link>
        </div>
        <ApiCall t={t} http={`GET /front_api/v1/catalog/listings?limit=${LISTINGS_READ}`} sdk={`const { listings } = await front.catalog.search({ limit: ${LISTINGS_READ} });`} />
        <ListingGrid listings={listings.slice(0, 8)} locale={locale} t={t} />
      </section>

      {sellers.length > 1 && (
        <section>
          <h2 className="mb-5 text-2xl font-semibold tracking-tight">{t('home.sellers')}</h2>
          <ApiCall t={t} http={`GET /front_api/v1/catalog/listings?limit=${LISTINGS_READ}`} sdk="const sellers = listings.map((listing) => listing.owner);" />
          <ul className="grid gap-4 sm:grid-cols-2">
            {sellers.map(({ seller, city, listings: items }) => (
              <li key={seller.key}>
                <Link href={paths.seller(locale, seller)} className="group flex h-full flex-col gap-4 rounded-xl border border-line bg-surface p-4 hover:border-accent">
                  <span className="grid grid-cols-3 gap-2">
                    {items.map((listing) => (
                      <span key={listing.id} className="aspect-square overflow-hidden rounded-lg bg-line">
                        {listing.cover && <img src={listing.cover} alt="" width={200} height={200} loading="lazy" className="h-full w-full object-cover" />}
                      </span>
                    ))}
                  </span>
                  <span className="flex items-center gap-3">
                    {seller.avatar && <img src={seller.avatar} alt="" width={44} height={44} loading="lazy" className="h-11 w-11 rounded-full object-cover" />}
                    <span>
                      <span className="block font-medium group-hover:text-accent">{seller.public_name}</span>
                      {city && <span className="block text-sm text-muted">{t('home.from', { city })}</span>}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label={t('checkout.title')} className="grid gap-8 rounded-2xl bg-ink px-6 py-10 text-paper sm:grid-cols-3 sm:px-10">
        {promises.map((key) => (
          <div key={key}>
            <p className="font-display text-lg font-semibold">{t(`home.promises.${key}Title`)}</p>
            <p className="mt-2 text-sm leading-relaxed opacity-80">{t(`home.promises.${key}Text`)}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
