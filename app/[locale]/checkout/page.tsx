import { AuthenticationError, type Checkout, type CheckoutBlocker, NotFoundError } from '@kreezalid/sdk/front';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApiCall } from '@/components/api-call';
import { CardPayment } from '@/components/card-payment';
import { buttonClass, FormContext, inputClass, Notice } from '@/components/forms';
import { deliveryAddress, OrderAddressLines, OrderDelivery, OrderLines, sellerName } from '@/components/order-summary';
import { cartKey } from '@/lib/cart';
import { checkoutErrorKey, labelParts, safeHref } from '@/lib/checkout';
import { placeFreeOrder } from '@/lib/checkout-actions';
import { marketplaceUrl } from '@/lib/config';
import { single } from '@/lib/form-errors';
import type { Locale, Translate } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { formatMoney } from '@/lib/money';
import { withQuery } from '@/lib/navigation';
import { paths } from '@/lib/paths';
import { getMember, memberClient } from '@/lib/session';

export async function generateMetadata({ params }: PageProps<'/[locale]/checkout'>): Promise<Metadata> {
  const { locale } = await params;
  return { title: getTranslator(locale as Locale)('checkout.title'), robots: { index: false } };
}

const ERROR_KEYS = [
  'accept_terms',
  'accept_seller_terms',
  'checkout_blocked',
  'card_declined',
  'payment_incomplete',
  'payment_in_progress',
  'service_unavailable',
  'rate_limited',
  'generic',
].map((code) => `checkout.errors.${code}`);

/** What stops the payment, in the buyer's language; the API's own message for a code this version does not know. */
function blockerMessage(blocker: CheckoutBlocker, t: Translate): string {
  const key = `checkout.blockers.${blocker.code}`;
  const text = t(key);
  return text === key ? blocker.message : text;
}

/** The terms the buyer accepts before paying, and their message to the sellers. */
function TermsFields({ checkout, t }: { checkout: Checkout; t: Translate }) {
  const base = marketplaceUrl();
  const marketplace = checkout.terms?.marketplace;
  const parts = labelParts(marketplace?.label, base);
  return (
    <>
      {marketplace?.required && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="accept_terms" value="1" required className="mt-1" />
          <span>
            {parts.length === 0
              ? t('checkout.acceptTerms')
              : parts.map((part, index) =>
                  part.href ? (
                    <a key={index} href={part.href} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                      {part.text}
                    </a>
                  ) : (
                    <span key={index}>{part.text}</span>
                  ),
                )}
          </span>
        </label>
      )}
      {(checkout.terms?.sellers ?? []).map((seller) => {
        const url = seller.url ? safeHref(seller.url, base) : null;
        return (
          <label key={seller.seller_id} className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="accept_seller_terms" value={seller.seller_id} required className="mt-1" />
            <span>
              {t('checkout.sellerTerms', { seller: seller.seller ?? '' })}{' '}
              {url && (
                <a href={url} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                  {t('checkout.readTerms')}
                </a>
              )}
            </span>
          </label>
        );
      })}
      <div className="space-y-1">
        <label htmlFor="checkout-message" className="block text-sm font-medium">
          {t('checkout.message')}
        </label>
        <textarea id="checkout-message" name="message" rows={3} maxLength={2000} className={inputClass} />
      </div>
    </>
  );
}

export default async function CheckoutPage({ params, searchParams }: PageProps<'/[locale]/checkout'>) {
  const locale = (await params).locale as Locale;
  const t = getTranslator(locale);
  const [member, key] = await Promise.all([getMember(locale), cartKey()]);
  if (!member) {
    redirect(withQuery(paths.signIn(locale), { next: paths.checkout(locale) }));
  }
  if (key === null) {
    redirect(paths.cart(locale));
  }

  let checkout: Checkout;
  try {
    checkout = await (await memberClient(locale)).checkout.get(key);
  } catch (error) {
    if (error instanceof AuthenticationError) {
      redirect(withQuery(paths.signIn(locale), { next: paths.checkout(locale) }));
    }
    if (error instanceof NotFoundError) {
      redirect(paths.cart(locale));
    }
    throw error;
  }
  const blockers = checkout.blockers ?? [];
  if (blockers.some((blocker) => blocker.code === 'cart_empty')) {
    redirect(paths.cart(locale));
  }

  const errorCode = single((await searchParams).error);
  const orders = checkout.orders ?? [];
  const currency = checkout.currency;
  const address = orders.map(deliveryAddress).find((found) => found !== null);
  const amountDue = Number(checkout.amount_due ?? 0);
  const publishableKey = checkout.payment?.publishable_key;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">{t('checkout.title')}</h1>
        {errorCode && <Notice tone="error">{t(checkoutErrorKey(errorCode))}</Notice>}
        <ApiCall t={t} http="GET /front_api/v1/carts/{url_key}/checkout" sdk="const checkout = await front.checkout.get(cart.url_key);" />

        {blockers.length > 0 && (
          <section role="alert" className="space-y-3 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900">
            <h2 className="font-semibold">{t('checkout.blocked')}</h2>
            <ul className="list-disc space-y-1 pl-5">
              {blockers.map((blocker, index) => (
                <li key={`${blocker.code}-${blocker.order_item_id ?? blocker.order_id ?? index}`}>{blockerMessage(blocker, t)}</li>
              ))}
            </ul>
            <Link href={paths.cart(locale)} className="inline-block font-medium underline">
              {t('checkout.backToCart')}
            </Link>
          </section>
        )}

        {orders.map((order) => (
          <section key={order.id} className="space-y-3 rounded-lg border border-line bg-surface p-4">
            <h2 className="font-semibold">{t('cart.soldBy', { name: sellerName(order) })}</h2>
            <OrderLines order={order} locale={locale} currency={currency} t={t} />
            <OrderDelivery order={order} locale={locale} currency={currency} t={t} />
          </section>
        ))}

        {address && (
          <section className="space-y-2 rounded-lg border border-line bg-surface p-4">
            <h2 className="font-semibold">{t('cart.address')}</h2>
            <OrderAddressLines address={address} locale={locale} />
            <Link href={paths.cart(locale)} className="text-sm text-muted underline hover:text-ink">
              {t('checkout.change')}
            </Link>
          </section>
        )}
      </div>

      <aside className="h-fit space-y-4 rounded-lg border border-line bg-surface p-4 lg:sticky lg:top-4">
        <div className="flex justify-between text-base font-semibold">
          <span>{t('checkout.toPay')}</span>
          <span>{formatMoney(amountDue, currency, locale)}</span>
        </div>

        {checkout.status !== 'ready' ? (
          <p className="text-sm text-muted">{t('checkout.fixFirst')}</p>
        ) : amountDue <= 0 ? (
          <form action={placeFreeOrder} className="space-y-4">
            <FormContext locale={locale} />
            <TermsFields checkout={checkout} t={t} />
            <p className="text-sm text-muted">{t('checkout.nothingToPay')}</p>
            <button type="submit" className={`${buttonClass} w-full`}>
              {t('checkout.placeOrder')}
            </button>
            <ApiCall t={t} http="POST /front_api/v1/carts/{url_key}/checkout" sdk={`await front.checkout.start(cart.url_key, { accept_terms: true });`} />
          </form>
        ) : publishableKey ? (
          <>
            <CardPayment
              locale={locale}
              publishableKey={publishableKey}
              labels={{
                card: t('checkout.card'),
                pay: t('checkout.pay', { amount: formatMoney(amountDue, currency, locale) }),
                paying: t('checkout.paying'),
                javascript: t('checkout.javascript'),
                errors: Object.fromEntries(ERROR_KEYS.map((errorKey) => [errorKey, t(errorKey)])),
              }}
            >
              <TermsFields checkout={checkout} t={t} />
            </CardPayment>
            <p className="text-xs text-muted">{t('checkout.cardPrivacy')}</p>
            <ApiCall t={t} http="POST /front_api/v1/carts/{url_key}/checkout" sdk={`const { payment } = await front.checkout.start(cart.url_key, { accept_terms: true });`} />
            <ApiCall t={t} http="POST /front_api/v1/carts/{url_key}/checkout/confirm" sdk={`await front.checkout.confirm(cart.url_key, { payment_method: 'pm_…' });`} />
          </>
        ) : (
          <p className="text-sm text-muted">{t('checkout.blockers.payment_unavailable')}</p>
        )}
      </aside>
    </div>
  );
}
