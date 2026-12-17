import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import { getCart, itemCount } from '@/lib/cart';
import { getCategories } from '@/lib/catalog';
import { siteUrl } from '@/lib/config';
import { isLocale, type Locale, locales, PATHNAME_HEADER } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { paths, switchLocale } from '@/lib/paths';
import { hasSession } from '@/lib/session';
import { theme } from '@/theme.config';
import '../globals.css';

const LANGUAGE_NAMES: Record<Locale, string> = { en: 'English', fr: 'Français', de: 'Deutsch', es: 'Español' };

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: theme.name, template: `%s · ${theme.name}` },
    description: isLocale(locale) ? theme.tagline[locale] : undefined,
    icons: { icon: theme.icon },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const t = getTranslator(locale);
  const [categories, requestHeaders, signedIn, cart] = await Promise.all([
    getCategories(locale),
    headers(),
    hasSession(),
    // The header must not fail with the cart: without an answer, it shows no count.
    getCart(locale).catch(() => null),
  ]);
  const count = itemCount(cart);
  const pathname = requestHeaders.get(PATHNAME_HEADER) ?? paths.home(locale);

  const style = Object.fromEntries([
    ...Object.entries(theme.colors).map(([name, value]) => [`--theme-${name}`, value]),
    ['--theme-font', theme.font],
  ]) as CSSProperties;

  return (
    <html lang={locale} style={style}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4">
            <Link href={paths.home(locale)} className="text-lg font-semibold tracking-tight">
              {theme.logo ? (
                <img src={theme.logo.src} alt={theme.name} width={theme.logo.width} height={theme.logo.height} />
              ) : (
                theme.name
              )}
            </Link>
            <form action={paths.search(locale)} method="get" role="search" className="order-last flex w-full sm:order-none sm:w-auto sm:flex-1">
              <label htmlFor="site-search" className="sr-only">
                {t('nav.search')}
              </label>
              <input
                id="site-search"
                type="search"
                name="q"
                placeholder={t('nav.searchPlaceholder')}
                className="min-w-0 flex-1 rounded-l-md border border-line bg-paper px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-r-md bg-accent px-4 py-2 text-sm font-medium text-on-accent">
                {t('nav.search')}
              </button>
            </form>
            <nav aria-label={t('nav.account')} className="ml-auto flex items-center gap-4 text-sm sm:ml-0">
              <Link href={signedIn ? paths.account(locale) : paths.signIn(locale)} className="hover:text-accent">
                {signedIn ? t('nav.account') : t('nav.signIn')}
              </Link>
              <Link
                href={paths.cart(locale)}
                aria-label={count > 0 ? t('nav.cartCount', { count }) : t('nav.cart')}
                className="flex items-center gap-1 font-medium hover:text-accent"
              >
                {t('nav.cart')}
                {count > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-on-accent">{count}</span>}
              </Link>
            </nav>
          </div>
          {categories.length > 0 && (
            <nav aria-label={t('nav.categories')} className="mx-auto max-w-6xl overflow-x-auto px-4 pb-3">
              <ul className="flex gap-5 text-sm whitespace-nowrap text-muted">
                {categories.map((category) => (
                  <li key={category.id}>
                    <Link href={paths.category(locale, category)} className="hover:text-ink">
                      {category.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>

        <footer className="border-t border-line bg-surface">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-muted">
            <span>{theme.name}</span>
            <nav aria-label={t('nav.language')}>
              <ul className="flex gap-4">
                {locales.map((other) => (
                  <li key={other}>
                    <Link
                      href={switchLocale(pathname, other)}
                      hrefLang={other}
                      lang={other}
                      aria-current={other === locale ? 'true' : undefined}
                      className={other === locale ? 'font-semibold text-ink' : 'hover:text-ink'}
                    >
                      {LANGUAGE_NAMES[other]}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
