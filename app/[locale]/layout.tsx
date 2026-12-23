import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import { AccountMenu } from '@/components/account-menu';
import { ApiToggle } from '@/components/api-call';
import { FormContext } from '@/components/forms';
import { signOut } from '@/lib/actions';
import { getCart, itemCount } from '@/lib/cart';
import { getCategories } from '@/lib/catalog';
import { siteUrl } from '@/lib/config';
import { isLocale, type Locale, locales, PATHNAME_HEADER } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { paths, switchLocale } from '@/lib/paths';
import { initials, shortName } from '@/lib/people';
import { getMember } from '@/lib/session';
import { theme } from '@/theme.config';
import '../globals.css';

const TEMPLATE_URL = 'https://github.com/kreezalid/marketplace-web-template';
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
  const [categories, requestHeaders, member, cart] = await Promise.all([
    // Without them the header has no menu, and /setup can still say why the marketplace refuses.
    getCategories(locale).catch(() => []),
    headers(),
    getMember(locale),
    // The header must not fail with the cart: without an answer, it shows no count.
    getCart(locale).catch(() => null),
  ]);
  const count = itemCount(cart);
  const pathname = requestHeaders.get(PATHNAME_HEADER) ?? paths.home(locale);

  const style = Object.fromEntries([
    ...Object.entries(theme.colors).map(([name, value]) => [`--theme-${name}`, value]),
    ['--theme-font', theme.font],
    ['--theme-display-font', theme.displayFont],
  ]) as CSSProperties;

  return (
    <html lang={locale} style={style}>
      <body className="group/page flex min-h-screen flex-col font-sans antialiased has-[#show-api]:pb-16">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4">
            <Link href={paths.home(locale)} className="font-display text-xl font-semibold tracking-tight">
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
              {member ? (
                <AccountMenu
                  name={shortName(member)}
                  initials={initials(member.first_name || member.public_name, member.last_name)}
                  label={t('nav.account')}
                  links={[
                    { href: paths.account(locale), label: t('account.title') },
                    { href: paths.orders(locale), label: t('orders.title') },
                  ]}
                >
                  <form action={signOut}>
                    <FormContext locale={locale} />
                    <button type="submit" className="w-full cursor-pointer px-4 py-2 text-left hover:bg-paper">
                      {t('auth.signOut')}
                    </button>
                  </form>
                </AccountMenu>
              ) : (
                <Link href={paths.signIn(locale)} className="hover:text-accent">
                  {t('nav.signIn')}
                </Link>
              )}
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
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-3">
            <div>
              <p className="font-display text-lg font-semibold">{theme.name}</p>
              <p className="mt-2 max-w-xs text-muted">{theme.tagline[locale]}</p>
            </div>
            <nav aria-label={t('footer.shop')}>
              <p className="font-medium">{t('footer.shop')}</p>
              <ul className="mt-3 space-y-2 text-muted">
                {categories.slice(0, 6).map((category) => (
                  <li key={category.id}>
                    <Link href={paths.category(locale, category)} className="hover:text-ink">
                      {category.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label={t('account.title')}>
              <p className="font-medium">{t('nav.account')}</p>
              <ul className="mt-3 space-y-2 text-muted">
                {[
                  member ? { href: paths.account(locale), label: t('account.title') } : { href: paths.signIn(locale), label: t('nav.signIn') },
                  member ? { href: paths.orders(locale), label: t('orders.title') } : { href: paths.signUp(locale), label: t('auth.createAccount') },
                  { href: paths.cart(locale), label: t('cart.title') },
                ].map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-ink">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="border-t border-line">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-sm text-muted">
              <p>
                {t('footer.builtWith')} ·{' '}
                <a href={TEMPLATE_URL} className="underline hover:text-ink">
                  {t('footer.source')}
                </a>
              </p>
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
          </div>
        </footer>
        <ApiToggle t={t} />
      </body>
    </html>
  );
}
