import type { Metadata } from 'next';
import Link from 'next/link';
import { ListingGrid } from '@/components/listing-card';
import { getCategories, searchCatalog } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { paths } from '@/lib/paths';
import { localeAlternates } from '@/lib/seo';
import { theme } from '@/theme.config';

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  return {
    title: { absolute: theme.name },
    description: theme.tagline[locale],
    alternates: localeAlternates(locale, ''),
  };
}

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const t = getTranslator(locale);
  const [categories, result] = await Promise.all([getCategories(locale), searchCatalog(locale, { limit: 12 })]);

  return (
    <div className="space-y-12">
      <section className="rounded-xl bg-ink px-6 py-12 text-paper sm:px-10">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{theme.name}</h1>
        <p className="mt-3 max-w-xl text-lg opacity-80">{theme.tagline[locale]}</p>
        <Link href={paths.search(locale)} className="mt-6 inline-block rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-on-accent">
          {t('home.browseAll')}
        </Link>
      </section>

      {categories.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-semibold tracking-tight">{t('home.categories')}</h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={paths.category(locale, category)}
                  className="flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface hover:border-accent"
                >
                  {category.image && <img src={category.image} alt={category.image_alt ?? ''} width={300} height={200} loading="lazy" className="aspect-[3/2] w-full object-cover" />}
                  <span className="p-3 text-sm font-medium">{category.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-semibold tracking-tight">{t('home.listings')}</h2>
          <Link href={paths.search(locale)} className="text-sm text-accent hover:underline">
            {t('home.browseAll')}
          </Link>
        </div>
        <ListingGrid listings={result.listings} locale={locale} t={t} />
      </section>
    </div>
  );
}
