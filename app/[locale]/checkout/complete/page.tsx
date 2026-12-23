import type { Order } from '@kreezalid/sdk/front';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApiCall } from '@/components/api-call';
import { buttonClass } from '@/components/forms';
import { OrderStatus, sellerName } from '@/components/order-summary';
import { parseOrderIds } from '@/lib/checkout';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { formatMoney } from '@/lib/money';
import { withQuery } from '@/lib/navigation';
import { paths } from '@/lib/paths';
import { getMember, memberClient } from '@/lib/session';

export async function generateMetadata({ params }: PageProps<'/[locale]/checkout/complete'>): Promise<Metadata> {
  const { locale } = await params;
  return { title: getTranslator(locale as Locale)('complete.title'), robots: { index: false } };
}

/** Where the payment lands: the orders it placed, read again from the API. */
export default async function CheckoutCompletePage({ params, searchParams }: PageProps<'/[locale]/checkout/complete'>) {
  const locale = (await params).locale as Locale;
  const t = getTranslator(locale);
  const member = await getMember(locale);
  if (!member) {
    redirect(withQuery(paths.signIn(locale), { next: paths.orders(locale) }));
  }
  const ids = parseOrderIds((await searchParams).orders);
  let orders: Order[] = [];
  if (ids.length > 0 && member.id) {
    // Filtered on the member as their customer: an id in the address cannot show someone else's order.
    const page = await (await memberClient(locale)).orders.list({ id: ids.join(','), customer_id: String(member.id), limit: ids.length });
    orders = page.data;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t('complete.title')}</h1>
      <p>{t('complete.placed', { email: member.email ?? '' })}</p>
      {ids.length > 0 && (
        <ApiCall t={t} http={`GET /front_api/v1/orders?id=${ids.join(',')}`} sdk={`const { data } = await front.orders.list({ id: '${ids.join(',')}', customer_id: String(member.id) });`} />
      )}
      {orders.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {orders.map((order) => (
            <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <Link href={paths.order(locale, order.id as number)} className="font-medium hover:underline">
                  {t('orders.number', { number: order.order_number ?? String(order.id) })}
                </Link>
                <p className="text-sm text-muted">{t('cart.soldBy', { name: sellerName(order) })}</p>
                <OrderStatus order={order} t={t} />
              </div>
              <span className="font-medium">{formatMoney(order.amount, order.currency, locale)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-3">
        <Link href={paths.orders(locale)} className={buttonClass}>
          {t('complete.seeOrders')}
        </Link>
        <Link href={paths.home(locale)} className="rounded-md px-4 py-2 text-sm text-accent hover:underline">
          {t('cart.continue')}
        </Link>
      </div>
    </div>
  );
}
