import type { Order, OrderAddress } from '@kreezalid/sdk/front';
import Link from 'next/link';
import { orderStatusKey } from '@/lib/checkout';
import type { Locale, Translate } from '@/lib/i18n';
import { getOrderPickup } from '@/lib/catalog';
import { formatMoney } from '@/lib/money';
import { paths } from '@/lib/paths';
import { AddressLines } from './address-form';
import { Pickup } from './pickup';

/** The seller of an order, as the API names them; empty when it only gives their id. */
export function sellerName(order: Order): string {
  return typeof order.supplier === 'object' && order.supplier !== null ? (order.supplier.public_name ?? '') : '';
}

/** The delivery address of an order; null when it has none (the API answers `[]`). */
export function deliveryAddress(order: Order): OrderAddress | null {
  const address = order.shippings?.address;
  return address && !Array.isArray(address) && address.street ? address : null;
}

/** An order's address, in the layout of the address book. */
export function OrderAddressLines({ address, locale }: { address: OrderAddress; locale: Locale }) {
  return (
    <AddressLines
      address={{
        first_name: address.name,
        address_line1: address.street,
        address_line2: address.street_option,
        address_zipcode: address.postcode,
        address_city: address.city,
        address_country: address.country,
      }}
      locale={locale}
    />
  );
}

/** The lines of an order, read-only: picture, title, variants, quantity and amount. */
export function OrderLines({ order, locale, currency, t }: { order: Order; locale: Locale; currency: string | undefined; t: Translate }) {
  return (
    <ul className="divide-y divide-line">
      {(order.order_items ?? []).map((item) => (
        <li key={item.id} className="flex items-center gap-4 py-3">
          {typeof item.listing_image === 'string' && (
            <img src={item.listing_image} alt="" width={48} height={48} className="h-12 w-12 rounded-md border border-line object-cover" />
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
            <p className="text-sm text-muted">{t('orders.quantity', { quantity: item.qty ?? 1 })}</p>
          </div>
          <span className="text-sm">{formatMoney(item.amount, item.currency ?? currency, locale)}</span>
        </li>
      ))}
    </ul>
  );
}

/** The delivery method of an order and its price, and where it is collected when it is; or that it needs none. */
export async function OrderDelivery({ order, locale, currency, t }: { order: Order; locale: Locale; currency: string | undefined; t: Translate }) {
  if (order.requires_shipping === false) {
    return <p className="text-sm text-muted">{t('cart.noDelivery')}</p>;
  }
  const shipping = order.shippings;
  if (!shipping?.title) {
    return null;
  }
  const price = Number(shipping.amount ?? 0) === 0 ? t('cart.free') : formatMoney(shipping.amount, currency, locale);
  const pickup = await getOrderPickup(locale, order);
  return (
    <div className="space-y-2">
      <p className="text-sm">{t('cart.deliveryChosen', { method: shipping.title, price })}</p>
      {pickup && shipping.id && pickup.methodIds.includes(shipping.id) && <Pickup place={pickup.place} t={t} />}
    </div>
  );
}

/** An order's status for its buyer, with what a card hold means while the seller decides. */
export function OrderStatus({ order, t }: { order: Order; t: Translate }) {
  const held = order.status === 'new' && order.psp_capture_funds_at_checkout === false && Number(order.amount ?? 0) > 0;
  return (
    <p className="text-sm">
      <span className="rounded-full border border-line px-2 py-0.5 text-xs font-medium">{t(orderStatusKey(order.status))}</span>
      {held && <span className="mt-1 block text-muted">{t('orders.held')}</span>}
    </p>
  );
}
