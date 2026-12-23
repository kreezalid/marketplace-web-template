import type { CatalogSearchQuery, CatalogSearchResult } from '@kreezalid/sdk/front';
import Link from 'next/link';
import type { Locale, Translate } from '@/lib/i18n';
import { paths } from '@/lib/paths';
import { href, type SearchState } from '@/lib/search-params';
import { ApiCall } from './api-call';
import { ListingGrid } from './listing-card';
import { Pagination } from './pagination';

type Facets = NonNullable<CatalogSearchResult['facets']>;
type AttributeFacet = NonNullable<Facets['attributes']>[number];

const field = 'w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm';

function RangeInputs({ name, label, min, max, valueMin, valueMax, t }: {
  name: string;
  label: string;
  min?: number;
  max?: number;
  valueMin?: number | null;
  valueMax?: number | null;
  t: Translate;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="flex gap-2">
        <label className="flex-1 text-xs text-muted">
          {t('search.min')}
          <input type="number" name={`${name}min`} min={0} step="any" placeholder={min?.toString()} defaultValue={valueMin ?? undefined} className={field} />
        </label>
        <label className="flex-1 text-xs text-muted">
          {t('search.max')}
          <input type="number" name={`${name}max`} min={0} step="any" placeholder={max?.toString()} defaultValue={valueMax ?? undefined} className={field} />
        </label>
      </div>
    </fieldset>
  );
}

function AttributeFilter({ facet, state, t }: { facet: AttributeFacet; state: SearchState; t: Translate }) {
  const name = `a.${facet.alias}`;
  if (facet.type === 'range') {
    const range = state.ranges[facet.alias];
    return (
      <RangeInputs
        name={`${name}.`}
        label={facet.title}
        min={facet.min}
        max={facet.max}
        valueMin={range?.min ?? facet.selected_min}
        valueMax={range?.max ?? facet.selected_max}
        t={t}
      />
    );
  }
  if (facet.type === 'toggle') {
    const current = state.toggles[facet.alias] ?? '';
    const answers = [
      { value: '', label: t('search.any') },
      { value: '1', label: `${t('search.yes')} (${facet.yes_count ?? 0})` },
      { value: '0', label: `${t('search.no')} (${facet.no_count ?? 0})` },
    ];
    return (
      <fieldset className="space-y-1">
        <legend className="text-sm font-medium">{facet.title}</legend>
        {answers.map((answer) => (
          <label key={answer.value} className="flex items-center gap-2 text-sm">
            <input type="radio" name={`${name}.is`} value={answer.value} defaultChecked={current === answer.value} />
            {answer.label}
          </label>
        ))}
      </fieldset>
    );
  }
  const options = facet.options ?? [];
  if (options.length === 0) {
    return null;
  }
  const selected = new Set(state.lists[facet.alias] ?? []);
  return (
    <fieldset className="space-y-1">
      <legend className="text-sm font-medium">{facet.title}</legend>
      {options.map((option) => {
        const value = option.slug || String(option.id);
        return (
          <label key={value} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name={name} value={value} defaultChecked={option.selected || selected.has(value)} />
            <span className="flex-1">{option.title}</span>
            <span className="text-xs text-muted">{option.count}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

/**
 * The results of a search or of a category, with their filters. The filters are a GET form
 * whose fields lib/search-params.ts reads back, so the page works without JavaScript and
 * every filtered page has its own address.
 */
export function SearchView({ locale, t, path, state, query, result, heading, intro }: {
  locale: Locale;
  t: Translate;
  /** Where the form is sent: the search page or the category page. */
  path: string;
  state: SearchState;
  /** What was asked of the API, for the "Show the API calls" switch. */
  query: CatalogSearchQuery;
  result: CatalogSearchResult;
  heading: string;
  intro?: React.ReactNode;
}) {
  const facets = result.facets ?? {};
  const total = result.pagination?.totalResultsCount ?? result.listings.length;
  const orderTypes = facets.order_types ?? [];
  const sortOptions = result.sort_options ?? [];

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{heading}</h1>
      {intro}
      <p className="mt-1 text-sm text-muted" role="status">
        {total === 1 ? t('search.result') : t('search.results', { count: total })}
      </p>
      <ApiCall t={t} http="GET /front_api/v1/catalog/listings" sdk={`const { listings, facets, pagination } = await front.catalog.search(${JSON.stringify(query, null, 2)});`} />

      <div className="mt-6 grid gap-8 md:grid-cols-[16rem_1fr]">
        <aside>
          {/* On a phone the filters start folded: a checkbox opens them, without a script. */}
          <input id="show-filters" type="checkbox" className="peer sr-only" />
          <label
            htmlFor="show-filters"
            className="flex cursor-pointer justify-between rounded-lg border border-line bg-surface px-4 py-3 text-sm font-medium peer-focus-visible:outline-2 peer-focus-visible:outline-accent md:hidden"
          >
            {t('search.filters')}
            <span aria-hidden="true">▾</span>
          </label>
          <div className="mt-4 hidden peer-checked:block md:mt-0 md:block">
            {(facets.categories ?? []).length > 0 && (
              <nav aria-label={t('search.subcategories')} className="mb-6">
                <h2 className="mb-2 text-sm font-medium">{t('search.subcategories')}</h2>
                <ul className="space-y-1 text-sm">
                  {(facets.categories ?? []).map((category) => (
                    <li key={category.id} className="flex justify-between gap-2">
                      <Link href={paths.category(locale, category)} className="text-accent hover:underline">
                        {category.title}
                      </Link>
                      <span className="text-xs text-muted">{category.count}</span>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            <form action={path} method="get" className="space-y-5 rounded-lg border border-line bg-surface p-4">
              <h2 className="text-sm font-semibold">{t('search.filters')}</h2>
              {state.q && <input type="hidden" name="q" value={state.q} />}

              {orderTypes.length > 0 && (
                <fieldset className="space-y-1">
                  <legend className="text-sm font-medium">{t('search.kind')}</legend>
                  {[{ slug: '', title: t('search.any'), count: undefined }, ...orderTypes].map((type) => (
                    <label key={type.slug ?? ''} className="flex items-center gap-2 text-sm">
                      <input type="radio" name="order_type" value={type.slug ?? ''} defaultChecked={(state.orderType ?? '') === (type.slug ?? '')} />
                      <span className="flex-1">{type.title}</span>
                      {type.count !== undefined && <span className="text-xs text-muted">{type.count}</span>}
                    </label>
                  ))}
                </fieldset>
              )}

              {(facets.price || state.priceMin !== undefined || state.priceMax !== undefined) && (
                <RangeInputs
                  name="price_"
                  label={t('search.price')}
                  min={facets.price?.min}
                  max={facets.price?.max}
                  valueMin={state.priceMin}
                  valueMax={state.priceMax}
                  t={t}
                />
              )}

              {(facets.attributes ?? []).map((facet) => (
                <AttributeFilter key={facet.alias} facet={facet} state={state} t={t} />
              ))}

              {sortOptions.length > 0 && (
                <label className="block space-y-1 text-sm font-medium">
                  {t('search.sort')}
                  <select name="sort" defaultValue={state.sort ?? sortOptions.find((option) => option.selected)?.handle ?? ''} className={field}>
                    <option value="">{t('search.sortDefault')}</option>
                    {sortOptions.map((option) => (
                      <option key={option.handle} value={option.handle}>
                        {option.title}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="flex items-center justify-between gap-3">
                <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent">
                  {t('search.apply')}
                </button>
                <Link href={href(path, { page: 1, q: state.q, lists: {}, ranges: {}, toggles: {} })} className="text-sm text-muted hover:text-ink">
                  {t('search.clear')}
                </Link>
              </div>
            </form>
          </div>
        </aside>

        <section aria-label={heading}>
          {result.listings.length === 0 ? (
            <p className="rounded-lg border border-line bg-surface p-6 text-sm text-muted">{t('search.noResults')}</p>
          ) : (
            <ListingGrid listings={result.listings} locale={locale} t={t} />
          )}
          {result.pagination && <Pagination path={path} state={state} page={result.pagination} t={t} />}
        </section>
      </div>
    </div>
  );
}
