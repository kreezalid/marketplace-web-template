import type { CartShippingRate, Order } from '@kreezalid/sdk/front';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AddressForm, AddressLines } from '@/components/address-form';
import { ApiCall } from '@/components/api-call';
import { buttonClass, FormContext, FormMessages, inputClass, secondaryButtonClass } from '@/components/forms';
import { sellerName } from '@/components/order-summary';
import { Pickup } from '@/components/pickup';
import { chooseAddress, chooseShipping, removeCartItem, updateCartItem } from '@/lib/actions';
import { cartKey, getCart } from '@/lib/cart';
import { getOrderPickup, type OrderPickup } from '@/lib/catalog';
import type { Locale, Translate } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { formatMoney } from '@/lib/money';
import { withQuery } from '@/lib/navigation';
import { formState } from '@/lib/page-messages';
import { paths } from '@/lib/paths';
import { getMember, memberClient } from '@/lib/session';

export async function generateMetadata({ params }: PageProps<'/[locale]/cart'>): Promise<Metadata> {
  const { locale } = await params;
  return { title: getTranslator(locale as Locale)('cart.title'), robots: { index: false } };
}

/** The delivery of one order: its method, chosen from the ones the API offers for it. */
function Delivery({ order, rates, pickup, locale, t, currency }: {
  order: Order;
  rates: CartShippingRate[] | null;
  pickup: OrderPickup | null;
  locale: Locale;
  t: Translate;
  currency: string | undefined;
}) {
  if (order.requires_shipping === false) {
    return <p className="text-sm text-muted">{t('cart.noDelivery')}</p>;
  }
  const current = order.shippings;
  const price = (amount: number | string | null | undefined) =>
    Number(amount ?? 0) === 0 ? t('cart.free') : formatMoney(amount, currency, locale);

  // A visitor sees the method the cart starts with; choosing needs an account.
  if (rates === null) {
    return current?.title ? (
      <p className="text-sm">{t('cart.deliveryChosen', { method: current.title, price: price(current.amount) })}</p>
    ) : null;
  }
  if (rates.length === 0) {
    return <p className="text-sm text-muted">{t('cart.noMethods')}</p>;
  }
  return (
    <form action={chooseShipping} className="space-y-2">
      <FormContext locale={locale} />
      <input type="hidden" name="order_id" value={order.id} />
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t('cart.delivery')}</legend>
        {rates.map((rate) => (
          <div key={rate.id}>
            <label className="flex items-start gap-2 text-sm">
              <input type="radio" name="shipping_method_id" value={rate.id} defaultChecked={rate.id === current?.id} required className="mt-1" />
              <span>
                <span className="font-medium">{rate.title}</span>, {price(rate.shipping_amount)}
                {rate.description && <span className="block text-muted">{rate.description}</span>}
              </span>
            </label>
            {pickup && rate.id && pickup.methodIds.includes(rate.id) && (
              <div className="ml-6">
                <Pickup place={pickup.place} t={t} />
              </div>
            )}
          </div>
        ))}
      </fieldset>
      <button type="submit" className={secondaryButtonClass}>
        {t('cart.choose')}
      </button>
      <ApiCall t={t} http={`GET /front_api/v1/carts/{url_key}/orders/${order.id}/available-shipping-methods`} sdk={`const methods = await front.carts.listShippingMethods(cart.url_key, ${order.id});`} />
      <ApiCall t={t} http={`PATCH /front_api/v1/carts/{url_key}/orders/${order.id}/shipping-method`} sdk={`await front.carts.setShippingMethod(cart.url_key, ${order.id}, { shipping_method_id: method.id });`} />
    </form>
  );
}

export default async function CartPage({ params, searchParams }: PageProps<'/[locale]/cart'>) {
  const locale = (await params).locale as Locale;
  const t = getTranslator(locale);
  const { errorKey } = formState(await searchParams);
  const [cart, member, key] = await Promise.all([getCart(locale), getMember(locale), cartKey()]);
  const orders = (cart?.orders ?? []).filter((order) => (order.order_items ?? []).length > 0);
  const currency = cart?.currency;

  if (!cart || orders.length === 0) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">{t('cart.title')}</h1>
        <FormMessages t={t} errorKey={errorKey} />
        <p className="text-muted">{t('cart.empty')}</p>
        {/* The first "Add to cart" creates the cart. */}
        <ApiCall t={t} http="POST /front_api/v1/carts" sdk="const cart = await front.carts.create();" />
        <Link href={paths.home(locale)} className="text-accent hover:underline">
          {t('cart.continue')}
        </Link>
      </div>
    );
  }

  const pickups = await Promise.all(orders.map((order) => getOrderPickup(locale, order)));
  // The delivery methods and the address book need a member: the API refuses them to a visitor.
  const front = member && key ? await memberClient(locale) : null;
  const [rates, addresses] = await Promise.all([
    Promise.all(orders.map((order) => (front && key && order.id ? front.carts.listShippingMethods(key, order.id).catch(() => []) : null))),
    front ? front.checkoutAddresses.list().catch(() => []) : [],
  ]);
  // A cart without an address answers `[]` where an address would be.
  const chosen = orders.map((order) => order.shippings?.address).find((address) => address && !Array.isArray(address) && address.street);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">{t('cart.title')}</h1>
        <FormMessages t={t} errorKey={errorKey} />
        <ApiCall t={t} http="GET /front_api/v1/carts/{url_key}" sdk="const cart = await front.carts.get(urlKey);" />

        {orders.map((order, index) => (
          <section key={order.id} className="space-y-4 rounded-lg border border-line bg-surface p-4">
            <h2 className="font-semibold">{t('cart.soldBy', { name: sellerName(order) })}</h2>
            <ul className="divide-y divide-line">
              {(order.order_items ?? []).map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-4 py-3">
                  {typeof item.listing_image === 'string' && (
                    <img src={item.listing_image} alt="" width={64} height={64} className="h-16 w-16 rounded-md border border-line object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    {item.listing_id ? (
                      <Link href={paths.listing(locale, { id: item.listing_id, title: item.listing_title })} className="font-medium hover:underline">
                        {item.listing_title}
                      </Link>
                    ) : (
                      <span className="font-medium">{item.listing_title}</span>
                    )}
                    {(item.variants ?? []).map((variant) => (
                      <p key={variant.id} className="text-sm text-muted">
                        {variant.title}
                      </p>
                    ))}
                    <p className="text-sm">{formatMoney(item.amount, currency, locale)}</p>
                  </div>
                  <form action={updateCartItem} className="flex items-center gap-2">
                    <FormContext locale={locale} />
                    <input type="hidden" name="order_item_id" value={item.id} />
                    <label className="sr-only" htmlFor={`qty-${item.id}`}>
                      {t('cart.quantity')}
                    </label>
                    <input id={`qty-${item.id}`} type="number" name="quantity" min={0} defaultValue={item.qty} className={`${inputClass} w-20`} />
                    <button type="submit" className={secondaryButtonClass}>
                      {t('cart.update')}
                    </button>
                  </form>
                  <form action={removeCartItem}>
                    <FormContext locale={locale} />
                    <input type="hidden" name="order_item_id" value={item.id} />
                    <button type="submit" className="text-sm text-muted underline hover:text-ink">
                      {t('cart.remove')}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
            <ApiCall t={t} http="PUT, DELETE /front_api/v1/carts/{url_key}/order_items/{order_item_id}" sdk={`await front.carts.updateItem(cart.url_key, item.id, { quantity: 2 });
await front.carts.removeItem(cart.url_key, item.id);`} />
            <Delivery order={order} rates={rates[index] ?? null} pickup={pickups[index] ?? null} locale={locale} t={t} currency={currency} />
          </section>
        ))}

        {member ? (
          <section className="space-y-4 rounded-lg border border-line bg-surface p-4">
            <h2 className="font-semibold">{t('cart.address')}</h2>
            {chosen && (
              <div>
                <p className="mb-1 text-sm text-muted">{t('cart.chosenAddress')}</p>
                <AddressLines
                  address={{
                    first_name: chosen.name,
                    address_line1: chosen.street,
                    address_line2: chosen.street_option,
                    address_zipcode: chosen.postcode,
                    address_city: chosen.city,
                    address_country: chosen.country,
                  }}
                  locale={locale}
                />
              </div>
            )}
            {addresses.length > 0 && (
              <form action={chooseAddress} className="space-y-2">
                <FormContext locale={locale} />
                {addresses.map((address) => (
                  <label key={address.id} className="flex items-start gap-2">
                    <input type="radio" name="checkout_address_id" value={address.id} required className="mt-1" />
                    <AddressLines address={address} locale={locale} />
                  </label>
                ))}
                <button type="submit" className={secondaryButtonClass}>
                  {t('cart.useAddress')}
                </button>
              </form>
            )}
            <details open={addresses.length === 0}>
              <summary className="cursor-pointer text-sm font-medium">{t('cart.newAddress')}</summary>
              <div className="mt-4">
                <AddressForm locale={locale} t={t} back={paths.cart(locale)} forCart defaultCountry={member.address_country ?? undefined} />
              </div>
            </details>
            <ApiCall t={t} http="GET /front_api/v1/account/checkout-addresses" sdk="const addresses = await front.checkoutAddresses.list();" />
            <ApiCall t={t} http="PUT /front_api/v1/carts/{url_key}/checkout-addresses/{checkout_address_id}" sdk="await front.carts.setCheckoutAddress(cart.url_key, address.id);" />
          </section>
        ) : (
          <section className="space-y-3 rounded-lg border border-line bg-surface p-4">
            <p className="text-sm">{t('cart.signInForDelivery')}</p>
            <div className="flex flex-wrap gap-3">
              <Link href={withQuery(paths.signIn(locale), { next: paths.cart(locale) })} className={buttonClass}>
                {t('nav.signIn')}
              </Link>
              <Link href={withQuery(paths.signUp(locale), { next: paths.cart(locale) })} className={secondaryButtonClass}>
                {t('auth.createAccount')}
              </Link>
            </div>
          </section>
        )}
      </div>

      <aside className="h-fit space-y-3 rounded-lg border border-line bg-surface p-4 text-sm lg:sticky lg:top-4">
        <dl className="space-y-2">
          <div className="flex justify-between">
            <dt className="text-muted">{t('cart.subtotal')}</dt>
            <dd>{formatMoney(cart.subtotal_amount, currency, locale)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">{t('cart.shipping')}</dt>
            <dd>{formatMoney(cart.shipping_amount, currency, locale)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
            <dt>{t('cart.total')}</dt>
            <dd>{formatMoney(cart.checkout_amount, currency, locale)}</dd>
          </div>
        </dl>
        {member ? (
          <Link href={paths.checkout(locale)} className={`${buttonClass} block text-center`}>
            {t('cart.checkout')}
          </Link>
        ) : (
          <p className="text-muted">{t('cart.signInToPay')}</p>
        )}
      </aside>
    </div>
  );
}
