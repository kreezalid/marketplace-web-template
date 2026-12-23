import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AddressForm, AddressLines } from '@/components/address-form';
import { ApiCall } from '@/components/api-call';
import { FormContext, FormMessages, secondaryButtonClass } from '@/components/forms';
import { OrderStatus, sellerName } from '@/components/order-summary';
import { formatDate } from '@/lib/dates';
import { deleteAddress, signOut } from '@/lib/actions';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { formatMoney } from '@/lib/money';
import { withQuery } from '@/lib/navigation';
import { formState } from '@/lib/page-messages';
import { paths } from '@/lib/paths';
import { shortName } from '@/lib/people';
import { getMember, memberClient } from '@/lib/session';

const ORDERS_SHOWN = 3;

export async function generateMetadata({ params }: PageProps<'/[locale]/account'>): Promise<Metadata> {
  const { locale } = await params;
  return { title: getTranslator(locale as Locale)('account.title'), robots: { index: false } };
}

export default async function AccountPage({ params, searchParams }: PageProps<'/[locale]/account'>) {
  const locale = (await params).locale as Locale;
  const t = getTranslator(locale);
  const member = await getMember(locale);
  if (!member) {
    redirect(withQuery(paths.signIn(locale), { next: paths.account(locale) }));
  }
  const { errorKey } = formState(await searchParams);
  const front = await memberClient(locale);
  const [addresses, orders] = await Promise.all([
    front.checkoutAddresses.list(),
    // A member who also sells gets their sales from the same route: `customer_id` keeps their purchases.
    front.orders.list({ customer_id: String(member.id), limit: ORDERS_SHOWN }),
  ]);
  const name = [member.first_name, member.last_name].filter(Boolean).join(' ') || member.public_name;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t('account.hello', { name: shortName(member) })}</h1>
          <p className="text-muted">
            {name} · {member.email}
          </p>
        </div>
        <form action={signOut}>
          <FormContext locale={locale} />
          <button type="submit" className={secondaryButtonClass}>
            {t('auth.signOut')}
          </button>
        </form>
      </header>
      <ApiCall t={t} http="GET /front_api/v1/auth/me" sdk={`const { user: member } = await front.auth.me();`} />
      <FormMessages t={t} errorKey={errorKey} />

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">{t('account.recentOrders')}</h2>
          {orders.data.length > 0 && (
            <Link href={paths.orders(locale)} className="text-sm font-medium text-accent hover:underline">
              {t('account.seeOrders')}
            </Link>
          )}
        </div>
        <ApiCall t={t} http={`GET /front_api/v1/orders?limit=${ORDERS_SHOWN}`} sdk={`const { data } = await front.orders.list({ customer_id: String(member.id), limit: ${ORDERS_SHOWN} });`} />
        {orders.data.length === 0 ? (
          <p className="text-sm text-muted">{t('orders.empty')}</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
            {orders.data.map((order) => (
              <li key={order.id}>
                <Link href={paths.order(locale, order.id as number)} className="flex flex-wrap items-start justify-between gap-3 p-4 hover:bg-paper">
                  <div className="space-y-1">
                    <p className="font-medium">{t('orders.number', { number: order.order_number ?? String(order.id) })}</p>
                    <p className="text-sm text-muted">{[sellerName(order), formatDate(order.checkout_at, locale)].filter(Boolean).join(' · ')}</p>
                    <OrderStatus order={order} t={t} />
                  </div>
                  <span className="font-medium">{formatMoney(order.amount, order.currency, locale)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">{t('account.addresses')}</h2>
        <ApiCall t={t} http="GET /front_api/v1/account/checkout-addresses" sdk="const addresses = await front.checkoutAddresses.list();" />
        {addresses.length === 0 ? (
          <p className="text-sm text-muted">{t('account.noAddresses')}</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {addresses.map((address) => (
              <li key={address.id} className="flex flex-col justify-between gap-3 rounded-lg border border-line bg-surface p-4">
                <div>
                  {address.description && <p className="mb-1 text-sm font-medium">{address.description}</p>}
                  <AddressLines address={address} locale={locale} />
                </div>
                <form action={deleteAddress}>
                  <FormContext locale={locale} />
                  <input type="hidden" name="checkout_address_id" value={address.id} />
                  <button type="submit" className="text-sm text-muted underline hover:text-ink">
                    {t('account.delete')}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <details className="rounded-lg border border-line bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium">{t('cart.newAddress')}</summary>
          <div className="mt-4">
            <AddressForm locale={locale} t={t} back={paths.account(locale)} forCart={false} defaultCountry={member.address_country ?? undefined} />
          </div>
        </details>
      </section>
    </div>
  );
}
