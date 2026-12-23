import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ApiCall } from '@/components/api-call';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { SearchView } from '@/components/search-view';
import { getCategories, getCategory, searchCatalog } from '@/lib/catalog';
import { categoryTrail } from '@/lib/categories';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { idFromSegment, paths } from '@/lib/paths';
import { href, isNarrowed, parseSearchParams, toCatalogQuery } from '@/lib/search-params';
import { localeAlternates } from '@/lib/seo';
import { summary, toParagraphs } from '@/lib/text';

type Props = PageProps<'/[locale]/categories/[category]'>;

async function load(props: Props) {
  const { locale: raw, category: segment } = await props.params;
  const locale = raw as Locale;
  const id = idFromSegment(segment);
  if (id === null) {
    notFound();
  }
  return { locale, segment, category: await getCategory(locale, id) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale, category } = await load(props);
  const state = parseSearchParams(await props.searchParams);
  const path = paths.category(locale, category).slice(locale.length + 1);
  return {
    title: category.meta?.title || category.title || undefined,
    description: category.meta?.description || summary(category.description) || undefined,
    alternates: localeAlternates(locale, path, state.page > 1 ? `page=${state.page}` : ''),
    robots: isNarrowed(state) ? { index: false, follow: true } : undefined,
  };
}

export default async function CategoryPage(props: Props) {
  const { locale, segment, category } = await load(props);
  const state = parseSearchParams(await props.searchParams);
  const path = paths.category(locale, category);
  if (path !== `/${locale}/categories/${segment}`) {
    permanentRedirect(href(path, state));
  }

  const t = getTranslator(locale);
  const query = toCatalogQuery(state, { category_id: category.id });
  const [tree, result] = await Promise.all([
    getCategories(locale),
    searchCatalog(locale, query),
  ]);
  const trail = categoryTrail(tree, category.id ?? 0).slice(0, -1);

  return (
    <>
      <Breadcrumbs
        t={t}
        items={[
          { label: t('nav.home'), href: paths.home(locale) },
          ...trail.map((parent) => ({ label: parent.title ?? '', href: paths.category(locale, parent) })),
          { label: category.title ?? '' },
        ]}
      />
      <SearchView
        locale={locale}
        t={t}
        path={path}
        state={state}
        query={query}
        result={result}
        heading={category.title ?? ''}
        intro={
          <>
            <ApiCall t={t} http={`GET /front_api/v1/categories/${category.id}`} sdk={`const category = await front.categories.get(${category.id}, { locale: '${locale}' });`} />
            {toParagraphs(category.description).map((paragraph, index) => (
              <p key={index} className="mt-2 max-w-3xl text-muted">
                {paragraph}
              </p>
            ))}
            {(category.children ?? []).length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {(category.children ?? []).map((child) => (
                  <li key={child.id}>
                    <Link href={paths.category(locale, child)} className="inline-block rounded-full border border-line bg-surface px-3 py-1 text-sm hover:border-accent">
                      {child.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        }
      />
    </>
  );
}
