import type { CatalogSearchQuery } from '@kreezalid/sdk/front';

/**
 * What a search or category page is asked for, read from its query string. The filter form
 * is a plain GET form, so it works without JavaScript; its fields are named:
 *
 * - `q`, `sort`, `page`, `price_min`, `price_max`, `order_type`;
 * - `a.<alias>` for a list attribute: an option slug, repeated for several;
 * - `a.<alias>.min` and `a.<alias>.max` for a range attribute;
 * - `a.<alias>.is`, `1` or `0`, for a yes-or-no attribute.
 */
export interface SearchState {
  q?: string;
  sort?: string;
  page: number;
  priceMin?: number;
  priceMax?: number;
  orderType?: string;
  lists: Record<string, string[]>;
  ranges: Record<string, { min?: number; max?: number }>;
  toggles: Record<string, '1' | '0'>;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

// Past this page the API's own limits apply anyway; it also keeps crawlers out of
// endless pagination.
const MAX_PAGE = 500;
const ALIAS = /^[a-z0-9_-]{1,64}$/i;

function all(value: string | string[] | undefined): string[] {
  if (value === undefined) {
    return [];
  }
  return (Array.isArray(value) ? value : [value]).flatMap((item) => item.split(',')).map((item) => item.trim()).filter(Boolean);
}

function first(value: string | string[] | undefined): string | undefined {
  const item = Array.isArray(value) ? value[0] : value;
  const trimmed = item?.trim();
  return trimmed === '' ? undefined : trimmed;
}

function amount(value: string | string[] | undefined): number | undefined {
  const text = first(value)?.replace(',', '.');
  if (text === undefined) {
    return undefined;
  }
  const number = Number(text);
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}

export function parseSearchParams(params: RawSearchParams): SearchState {
  const page = Math.trunc(Number(first(params.page) ?? '1'));
  const state: SearchState = {
    q: first(params.q)?.slice(0, 200),
    sort: first(params.sort),
    page: Number.isFinite(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1,
    priceMin: amount(params.price_min),
    priceMax: amount(params.price_max),
    orderType: first(params.order_type),
    lists: {},
    ranges: {},
    toggles: {},
  };

  for (const [name, value] of Object.entries(params)) {
    const match = /^a\.([^.]+)(?:\.(min|max|is))?$/.exec(name);
    if (!match || !ALIAS.test(match[1] ?? '')) {
      continue;
    }
    const alias = match[1] as string;
    const suffix = match[2] as 'min' | 'max' | 'is' | undefined;
    if (suffix === 'is') {
      const answer = first(value);
      if (answer === '1' || answer === '0') {
        state.toggles[alias] = answer;
      }
      continue;
    }
    if (suffix !== undefined) {
      const number = amount(value);
      if (number !== undefined) {
        state.ranges[alias] = { ...state.ranges[alias], [suffix]: number };
      }
      continue;
    }
    const values = all(value);
    if (values.length > 0) {
      state.lists[alias] = [...new Set(values)];
    }
  }
  return state;
}

/** The API query for a state, plus what the page itself fixes (its category or seller). */
export function toCatalogQuery(
  state: SearchState,
  fixed: Pick<CatalogSearchQuery, 'category_id' | 'seller_id' | 'locale' | 'limit'> = {},
): CatalogSearchQuery {
  const attributes: Record<string, unknown> = {};
  for (const [alias, values] of Object.entries(state.lists)) {
    attributes[alias] = values.join(',');
  }
  for (const [alias, range] of Object.entries(state.ranges)) {
    attributes[alias] = range;
  }
  for (const [alias, answer] of Object.entries(state.toggles)) {
    attributes[alias] = answer;
  }
  return {
    ...fixed,
    q: state.q,
    sort: state.sort,
    page: state.page,
    price_min: state.priceMin,
    price_max: state.priceMax,
    order_type: state.orderType,
    attributes: Object.keys(attributes).length > 0 ? attributes : undefined,
  };
}

/** The query string of a state, in a stable order, without its defaults. */
export function toSearchParams(state: SearchState): URLSearchParams {
  const params = new URLSearchParams();
  const set = (name: string, value: string | number | undefined): void => {
    if (value !== undefined) {
      params.append(name, String(value));
    }
  };
  set('q', state.q);
  set('order_type', state.orderType);
  set('price_min', state.priceMin);
  set('price_max', state.priceMax);
  for (const alias of Object.keys(state.lists).sort()) {
    for (const value of state.lists[alias] ?? []) {
      set(`a.${alias}`, value);
    }
  }
  for (const alias of Object.keys(state.ranges).sort()) {
    set(`a.${alias}.min`, state.ranges[alias]?.min);
    set(`a.${alias}.max`, state.ranges[alias]?.max);
  }
  for (const alias of Object.keys(state.toggles).sort()) {
    set(`a.${alias}.is`, state.toggles[alias]);
  }
  set('sort', state.sort);
  if (state.page > 1) {
    set('page', state.page);
  }
  return params;
}

export function href(path: string, state: SearchState): string {
  const query = toSearchParams(state).toString();
  return query === '' ? path : `${path}?${query}`;
}

/** Whether the visitor narrowed the page: such pages are not indexed. */
export function isNarrowed(state: SearchState): boolean {
  return (
    state.q !== undefined ||
    state.sort !== undefined ||
    state.priceMin !== undefined ||
    state.priceMax !== undefined ||
    state.orderType !== undefined ||
    Object.keys(state.lists).length > 0 ||
    Object.keys(state.ranges).length > 0 ||
    Object.keys(state.toggles).length > 0
  );
}
