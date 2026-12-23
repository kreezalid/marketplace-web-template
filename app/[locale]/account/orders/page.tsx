import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApiCall } from '@/components/api-call';
import { OrderStatus, sellerName } from '@/components/order-summary';
import { single } from '@/lib/form-errors';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { formatMoney } from '@/lib/money';
import { withQuery } from '@/lib/navigation';
import { paths } from '@/lib/paths';
import { getMember, memberClient } from '@/lib/session';
import { formatDate } from '@/lib/dates';

const PER_PAGE = 20;

export async function generateMetadata({ params }: PageProps<'/[locale]/account/orders'>): Promise<Metadata> {
  const { locale } = await params;
  return { title: getTranslator(locale as Locale)('orders.title'), robots: { index: false } };
}

/** The orders the member placed as a buyer, most recent first. */
export default async function OrdersPage({ params, searchParams }: PageProps<'/[locale]/account/orders'>) {
  const locale = (await params).locale as Locale;
  const t = getTranslator(locale);
  const member = await getMember(locale);
  if (!member?.id) {
    redirect(withQuery(paths.signIn(locale), { next: paths.orders(locale) }));
  }
  const requested = Number(single((await searchParams).page));
  const page = Number.isInteger(requested) && requested > 1 ? requested : 1;
  // A member who also sells gets their sales from the same route: `customer_id` keeps their purchases.
  const result = await (await memberClient(locale)).orders.list({ customer_id: String(member.id), page, limit: PER_PAGE });
  const link = 'rounded-md border border-line bg-surface px-3 py-2 hover:border-accent';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <nav className="text-sm">
        <Link href={paths.account(locale)} className="text-muted hover:text-ink">
          {t('account.title')}
        </Link>
      </nav>
      <h1 className="text-2xl font-semibold tracking-tight">{t('orders.title')}</h1>
      <ApiCall t={t} http={`GET /front_api/v1/orders?limit=${PER_PAGE}&page=${page}`} sdk={`const { data, hasMore } = await front.orders.list({ customer_id: String(member.id), page: ${page}, limit: ${PER_PAGE} });`} />
      {result.data.length === 0 ? (
        <p className="text-muted">{t('orders.empty')}</p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {result.data.map((order) => (
            <li key={order.id}>
              <Link href={paths.order(locale, order.id as number)} className="flex flex-wrap items-start justify-between gap-3 p-4 hover:bg-paper">
                <div className="space-y-1">
                  <p className="font-medium">{t('orders.number', { number: order.order_number ?? String(order.id) })}</p>
                  <p className="text-sm text-muted">
                    {[sellerName(order), formatDate(order.checkout_at, locale)].filter(Boolean).join(' · ')}
                  </p>
                  <OrderStatus order={order} t={t} />
                </div>
                <span className="font-medium">{formatMoney(order.amount, order.currency, locale)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || result.hasMore) && (
        <nav aria-label={t('pagination.label')} className="flex items-center justify-center gap-3 text-sm">
          {page > 1 && (
            <Link href={withQuery(paths.orders(locale), { page: page > 2 ? String(page - 1) : undefined })} rel="prev" className={link}>
              {t('pagination.previous')}
            </Link>
          )}
          {result.hasMore && (
            <Link href={withQuery(paths.orders(locale), { page: String(page + 1) })} rel="next" className={link}>
              {t('pagination.next')}
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
