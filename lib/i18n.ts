export const locales = ['en', 'fr', 'de', 'es'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

/** Set by proxy.ts: the path of the page, for the links to the same page in other languages. */
export const PATHNAME_HEADER = 'x-storefront-pathname';

export function isLocale(value: string | undefined): value is Locale {
  return (locales as readonly string[]).includes(value ?? '');
}

/**
 * The supported locale the visitor prefers, from an `Accept-Language` header such as
 * `fr-CH, fr;q=0.9, en;q=0.8`. Regions are ignored: `fr-CH` counts as `fr`.
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale {
  const ranked = (acceptLanguage ?? '')
    .split(',')
    .map((part, index) => {
      const [tag = '', ...parameters] = part.trim().split(';');
      const q = parameters.map((p) => p.trim()).find((p) => p.startsWith('q='));
      const weight = q === undefined ? 1 : Number(q.slice(2));
      return { language: tag.toLowerCase().split('-')[0] ?? '', weight: Number.isNaN(weight) ? 0 : weight, index };
    })
    .filter((entry) => entry.language !== '' && entry.weight > 0)
    // Equal weights keep the order of the header.
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  return ranked.map((entry) => entry.language).find(isLocale) ?? defaultLocale;
}

export type Messages = { [key: string]: string | Messages };

/**
 * Looks up `key` (`search.results`) in a dictionary and fills its `{placeholders}`. A
 * missing key renders as itself, so a forgotten translation shows on the page instead of
 * an empty string.
 */
export function translate(messages: Messages, key: string, values: Record<string, string | number> = {}): string {
  let node: string | Messages | undefined = messages;
  for (const part of key.split('.')) {
    node = typeof node === 'object' ? node[part] : undefined;
  }
  if (typeof node !== 'string') {
    return key;
  }
  return node.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match));
}

export type Translate = (key: string, values?: Record<string, string | number>) => string;
