import type { Locale } from './lib/i18n.ts';

/**
 * The look of the storefront, in one place. Colors are CSS colors; each becomes a
 * Tailwind color of the same name (`bg-accent`, `text-muted`…), so changing one here
 * changes every page.
 */
export const theme = {
  name: 'Marketplace',
  /** Shown under the name on the home page, per locale. */
  tagline: {
    en: 'Independent sellers, one checkout.',
    fr: 'Des vendeurs indépendants, un seul panier.',
    de: 'Unabhängige Verkäufer, ein Warenkorb.',
    es: 'Vendedores independientes, una sola cesta.',
  } satisfies Record<Locale, string>,
  /**
   * An image in `public/`, or `null` to show the name in text. Width and height are the
   * size it is drawn at in the header.
   */
  logo: null as { src: string; width: number; height: number } | null,
  /** Browser tab icon, in `public/`. */
  icon: '/favicon.svg',
  colors: {
    /** Text and dark surfaces. */
    ink: '#1a1524',
    /** Secondary text. */
    muted: '#615a6e',
    /** Page background. */
    paper: '#f7f4ed',
    /** Cards and inputs. */
    surface: '#ffffff',
    /** Borders and separators. */
    line: '#e4ded2',
    /** Links, buttons and focus rings. */
    accent: '#5b3fe3',
    /** Text on the accent color. */
    'on-accent': '#ffffff',
  },
  /** CSS font stack of the whole site. */
  font: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
};
