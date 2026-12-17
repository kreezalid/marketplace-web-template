import { type Cart, NotFoundError } from '@kreezalid/sdk/front';
import { cookies } from 'next/headers';
import { cache } from 'react';
import type { Locale } from './i18n.ts';
import { CART_COOKIE, memberClient } from './session.ts';

/** The key of the visitor's cart, from its cookie. */
export async function cartKey(): Promise<string | null> {
  return (await cookies()).get(CART_COOKIE)?.value ?? null;
}

/**
 * The visitor's cart, once per request; null when there is none, or when it was closed
 * (paid) or belongs to another member. Read with a member's token, a guest cart becomes
 * theirs: that is how a cart started before signing in follows the member.
 */
export const getCart = cache(async (locale: Locale): Promise<Cart | null> => {
  const key = await cartKey();
  if (key === null) {
    return null;
  }
  try {
    return await (await memberClient(locale)).carts.get(key);
  } catch (error) {
    if (error instanceof NotFoundError) {
      return null;
    }
    throw error;
  }
});

/** How many items the cart holds, for the header. */
export function itemCount(cart: Cart | null): number {
  return (cart?.orders ?? []).reduce(
    (total, order) => total + (order.order_items ?? []).reduce((sum, item) => sum + (item.qty ?? 0), 0),
    0,
  );
}
