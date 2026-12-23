import { NotFoundError, type Order } from '@kreezalid/sdk/front';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ApiCall } from '@/components/api-call';
import { deliveryAddress, OrderAddressLines, OrderDelivery, OrderLines, OrderStatus, sellerName } from '@/components/order-summary';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { formatMoney } from '@/lib/money';
import { withQuery } from '@/lib/navigation';
import { idFromSegment, paths } from '@/lib/paths';
import { getMember, memberClient } from '@/lib/session';
import { formatDate } from '@/lib/dates';

export async function generateMetadata({ params }: PageProps<'/[locale]/account/orders/[order]'>): Promise<Metadata> {
  const { locale } = await params;
  return { title: getTranslator(locale as Locale)('orders.title'), robots: { index: false } };
}

function customerId(order: Order): number | undefined {
  return typeof order.customer === 'number' ? order.customer : (order.customer?.id ?? undefined);
}

/** One order of the member as its buyer: lines, delivery, address, status. */
export default async function OrderPage({ params }: PageProps<'/[locale]/account/orders/[order]'>) {
  const { locale: value, order: segment } = await params;
  const locale = value as Locale;
  const t = getTranslator(locale);
  const id = idFromSegment(segment);
  const member = await getMember(locale);
  if (!member) {
    redirect(withQuery(paths.signIn(locale), { next: id ? paths.order(locale, id) : paths.orders(locale) }));
  }
  if (id === null) {
    notFound();
  }
  let order: Order;
  try {
    order = await (await memberClient(locale)).orders.get(id);
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }
  // The route answers the order's seller too: this page is the buyer's.
  if (customerId(order) !== member.id) {
    notFound();
  }
  const currency = order.currency;
  const address = deliveryAddress(order);
  const supplier = typeof order.supplier === 'object' ? order.supplier : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <nav className="text-sm">
        <Link href={paths.orders(locale)} className="text-muted hover:text-ink">
          {t('orders.back')}
        </Link>
      </nav>
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">{t('orders.number', { number: order.order_number ?? String(order.id) })}</h1>
        {order.checkout_at && <p className="text-muted">{t('orders.placedOn', { date: formatDate(order.checkout_at, locale) })}</p>}
        <OrderStatus order={order} t={t} />
      </header>
      <ApiCall t={t} http={`GET /front_api/v1/orders/${order.id}`} sdk={`const order = await front.orders.get(${order.id});`} />

      <section className="space-y-3 rounded-lg border border-line bg-surface p-4">
        <h2 className="font-semibold">
          {supplier?.key ? (
            <Link href={paths.seller(locale, supplier)} className="hover:underline">
              {t('cart.soldBy', { name: sellerName(order) })}
            </Link>
          ) : (
            t('cart.soldBy', { name: sellerName(order) })
          )}
        </h2>
        <OrderLines order={order} locale={locale} currency={currency} t={t} />
        <OrderDelivery order={order} locale={locale} currency={currency} t={t} />
        {order.shippings?.tracking_number && <p className="text-sm">{t('orders.tracking', { number: order.shippings.tracking_number })}</p>}
        {order.hand_delivery_code && <p className="text-sm">{t('orders.handDelivery', { code: order.hand_delivery_code })}</p>}
        <div className="flex justify-between border-t border-line pt-3 font-semibold">
          <span>{t('cart.total')}</span>
          <span>{formatMoney(order.amount, order.currency, locale)}</span>
        </div>
      </section>

      {address && (
        <section className="space-y-2 rounded-lg border border-line bg-surface p-4">
          <h2 className="font-semibold">{t('cart.address')}</h2>
          <OrderAddressLines address={address} locale={locale} />
        </section>
      )}

      {order.checkout_message && (
        <section className="space-y-2 rounded-lg border border-line bg-surface p-4">
          <h2 className="font-semibold">{t('orders.message')}</h2>
          <p className="text-sm whitespace-pre-line">{order.checkout_message}</p>
        </section>
      )}
    </div>
  );
}
