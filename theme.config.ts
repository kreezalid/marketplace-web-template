import type { Locale } from './lib/i18n.ts';

/**
 * The look of the storefront, in one place. Colors are CSS colors; each becomes a
 * Tailwind color of the same name (`bg-accent`, `text-muted`…), so changing one here
 * changes every page.
 *
 * Kiln & Loom is the identity of the template's demo store. Replace it with yours.
 */
export const theme = {
  name: 'Kiln & Loom',
  /** Shown under the name on the home page, per locale. */
  tagline: {
    en: 'Stoneware and linen from independent makers.',
    fr: 'Grès et lin de créateurs indépendants.',
    de: 'Steinzeug und Leinen von unabhängigen Herstellern.',
    es: 'Gres y lino de artesanos independientes.',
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
    ink: '#1f1d1a',
    /** Secondary text. */
    muted: '#6b655c',
    /** Page background. */
    paper: '#f6f2ea',
    /** Cards and inputs. */
    surface: '#ffffff',
    /** Borders and separators. */
    line: '#e3dccd',
    /** Links, buttons and focus rings. */
    accent: '#8f6114',
    /** Text on the accent color. */
    'on-accent': '#ffffff',
  },
  /** CSS font stack of the whole site. */
  font: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  /** CSS font stack of the titles. Fraunces is installed from npm and loaded in app/globals.css. */
  displayFont: '"Fraunces Variable", Georgia, serif',
};
