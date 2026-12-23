import type { Metadata } from 'next';
import { SearchView } from '@/components/search-view';
import { searchCatalog } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { paths } from '@/lib/paths';
import { isNarrowed, parseSearchParams, toCatalogQuery } from '@/lib/search-params';
import { localeAlternates } from '@/lib/seo';

export async function generateMetadata({ params, searchParams }: PageProps<'/[locale]/search'>): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const state = parseSearchParams(await searchParams);
  const t = getTranslator(locale);
  return {
    title: state.q ? t('search.titleFor', { q: state.q }) : t('search.title'),
    alternates: localeAlternates(locale, '/search'),
    // A search or a filter makes endless near-duplicates: only the plain list is indexed.
    robots: isNarrowed(state) || state.page > 1 ? { index: false, follow: true } : undefined,
  };
}

export default async function SearchPage({ params, searchParams }: PageProps<'/[locale]/search'>) {
  const locale = (await params).locale as Locale;
  const state = parseSearchParams(await searchParams);
  const t = getTranslator(locale);
  const query = toCatalogQuery(state);
  const result = await searchCatalog(locale, query);

  return (
    <SearchView
      locale={locale}
      t={t}
      path={paths.search(locale)}
      state={state}
      query={query}
      result={result}
      heading={state.q ? t('search.titleFor', { q: state.q }) : t('search.title')}
    />
  );
}
