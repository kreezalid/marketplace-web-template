'use server';

import { AuthenticationError, type FrontClient, KreezalidError, NotFoundError, ValidationError } from '@kreezalid/sdk/front';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cartKey } from './cart.ts';
import { signupGroupId, storefrontOptions } from './config.ts';
import { defaultLocale, type Locale } from './i18n.ts';
import { formLocale, safeNext, withQuery } from './navigation.ts';
import { paths } from './paths.ts';
import { CART_COOKIE, cookieOptions, memberClient } from './session.ts';

// Every form of the site posts to one of these Server Actions, and each answers with a
// redirect: the forms work without JavaScript, and a reload never posts twice. An error
// comes back as `?error=<code>`, which the page turns into a message.

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function integer(form: FormData, name: string): number | null {
  const value = Number(text(form, name));
  return Number.isInteger(value) && value > 0 ? value : null;
}

function context(form: FormData): { locale: Locale; back: string } {
  const locale = formLocale(form.get('locale'), defaultLocale);
  return { locale, back: safeNext(form.get('back'), paths.home(locale)) };
}

/** The first refused field of a 422, or the error's code. */
function reason(error: unknown): string {
  if (error instanceof ValidationError) {
    return error.errors[0]?.code ?? error.code;
  }
  return error instanceof KreezalidError ? error.code : 'unknown';
}

/**
 * Without a storefront key, the API signs a member in and then refuses every call made with
 * their token: stop before, rather than leave an account nobody can use on this site.
 */
function requireStorefrontKey(back: string, next: string): void {
  if (!storefrontOptions().storefrontKey) {
    redirect(withQuery(back, { error: 'storefront_key_missing', next }));
  }
}

async function setCartKey(key: string): Promise<void> {
  (await cookies()).set(CART_COOKIE, key, cookieOptions());
}

/**
 * Brings the visitor's cart along once they are signed in. A guest cart read with the
 * member's token becomes theirs; without one, their latest open cart becomes the current one.
 */
async function adoptCart(front: FrontClient): Promise<void> {
  const key = await cartKey();
  if (key !== null) {
    try {
      await front.carts.get(key);
      return;
    } catch (error) {
      if (!(error instanceof NotFoundError)) {
        throw error;
      }
    }
  }
  let carts: Awaited<ReturnType<FrontClient['carts']['list']>> = [];
  try {
    carts = await front.carts.list();
  } catch {
    // Finding a previous cart is a convenience: signing in goes on without it.
  }
  const open = carts
    .filter((cart) => cart.cart_status === 'open' && cart.url_key)
    .sort((a, b) => String(b.modified ?? '').localeCompare(String(a.modified ?? '')));
  const jar = await cookies();
  if (open[0]?.url_key) {
    jar.set(CART_COOKIE, open[0].url_key, cookieOptions());
  } else {
    jar.delete(CART_COOKIE);
  }
}

export async function signIn(form: FormData): Promise<void> {
  const { locale } = context(form);
  const next = safeNext(form.get('next'), paths.account(locale));
  requireStorefrontKey(paths.signIn(locale), next);
  const front = await memberClient(locale, { writable: true });
  try {
    await front.auth.login({ email: text(form, 'email'), password: String(form.get('password') ?? '') });
  } catch (error) {
    redirect(withQuery(paths.signIn(locale), { error: reason(error), next }));
  }
  await adoptCart(front);
  redirect(next);
}

export async function signUp(form: FormData): Promise<void> {
  const { locale } = context(form);
  const next = safeNext(form.get('next'), paths.account(locale));
  requireStorefrontKey(paths.signUp(locale), next);
  const email = text(form, 'email');
  const password = String(form.get('password') ?? '');
  const front = await memberClient(locale, { writable: true });
  try {
    await front.account.create({
      email,
      password,
      first_name: text(form, 'first_name') || undefined,
      last_name: text(form, 'last_name') || undefined,
      group_id: signupGroupId(),
      lang: locale,
    });
  } catch (error) {
    redirect(withQuery(paths.signUp(locale), { error: reason(error), next }));
  }
  try {
    await front.auth.login({ email, password });
  } catch {
    // The marketplace asks new members to confirm their address before they sign in.
    redirect(withQuery(paths.signIn(locale), { notice: 'confirm', next }));
  }
  await adoptCart(front);
  redirect(next);
}

export async function signOut(form: FormData): Promise<void> {
  const { locale } = context(form);
  const front = await memberClient(locale, { writable: true });
  try {
    await front.auth.logout();
  } catch {
    // The API may have ended the session already: the cookies go all the same.
  }
  const jar = await cookies();
  jar.delete(CART_COOKIE);
  redirect(paths.home(locale));
}

export async function requestPasswordReset(form: FormData): Promise<void> {
  const { locale } = context(form);
  try {
    await (await memberClient(locale)).account.requestPasswordReset({ email: text(form, 'email') });
  } catch (error) {
    redirect(withQuery(paths.forgotPassword(locale), { error: reason(error) }));
  }
  // The same answer whether the address has an account or not.
  redirect(withQuery(paths.forgotPassword(locale), { notice: 'sent' }));
}

export async function resetPassword(form: FormData): Promise<void> {
  const { locale } = context(form);
  const token = text(form, 'token');
  const email = text(form, 'email');
  try {
    await (await memberClient(locale)).account.resetPassword({ token, email, password: String(form.get('password') ?? '') });
  } catch (error) {
    redirect(withQuery(paths.resetPassword(locale), { error: reason(error), token, email }));
  }
  redirect(withQuery(paths.signIn(locale), { notice: 'reset' }));
}

export async function activateAccount(form: FormData): Promise<void> {
  const { locale } = context(form);
  const token = text(form, 'token');
  try {
    await (await memberClient(locale)).account.activate({ token });
  } catch (error) {
    const code = reason(error);
    if (code === 'already_active') {
      redirect(withQuery(paths.signIn(locale), { notice: 'activated' }));
    }
    redirect(withQuery(paths.activateAccount(locale), { error: code, token }));
  }
  redirect(withQuery(paths.signIn(locale), { notice: 'activated' }));
}

/** Runs a cart or account call for a member: a refused session sends them to sign in. */
async function asMember<T>(locale: Locale, back: string, call: (front: FrontClient) => Promise<T>): Promise<T> {
  const front = await memberClient(locale, { writable: true });
  try {
    return await call(front);
  } catch (error) {
    if (error instanceof AuthenticationError) {
      redirect(withQuery(paths.signIn(locale), { next: back }));
    }
    redirect(withQuery(back, { error: reason(error) }));
  }
}

export async function addToCart(form: FormData): Promise<void> {
  const { locale, back } = context(form);
  const listingId = integer(form, 'listing_id');
  const variant = integer(form, 'variant_id');
  if (listingId === null) {
    redirect(back);
  }
  const item = { listing_id: listingId, quantity: integer(form, 'quantity') ?? 1, ...(variant ? { variants: [variant] } : {}) };
  await asMember(locale, back, async (front) => {
    let key = await cartKey();
    if (key !== null) {
      try {
        await front.carts.addItem(key, item);
        return;
      } catch (error) {
        // A cart paid or attached to another member: start a new one.
        if (!(error instanceof NotFoundError)) {
          throw error;
        }
      }
    }
    key = (await front.carts.create()).url_key ?? null;
    if (key === null) {
      throw new Error('The API created a cart without a key.');
    }
    await setCartKey(key);
    await front.carts.addItem(key, item);
  });
  redirect(paths.cart(locale));
}

async function currentCartKey(locale: Locale): Promise<string> {
  const key = await cartKey();
  if (key === null) {
    redirect(paths.cart(locale));
  }
  return key;
}

/**
 * Takes an item out of the cart. The cart goes with its last item, and the API then answers
 * that it does not exist: the item is gone all the same.
 */
async function removeItem(front: FrontClient, key: string, itemId: number): Promise<void> {
  try {
    await front.carts.removeItem(key, itemId);
  } catch (error) {
    if (!(error instanceof NotFoundError)) {
      throw error;
    }
  }
}

export async function updateCartItem(form: FormData): Promise<void> {
  const { locale } = context(form);
  const key = await currentCartKey(locale);
  const itemId = integer(form, 'order_item_id');
  const quantity = Number(text(form, 'quantity'));
  if (itemId !== null) {
    await asMember(locale, paths.cart(locale), async (front) => {
      if (quantity > 0) {
        await front.carts.updateItem(key, itemId, { quantity: Math.floor(quantity) });
      } else {
        await removeItem(front, key, itemId);
      }
    });
  }
  redirect(paths.cart(locale));
}

export async function removeCartItem(form: FormData): Promise<void> {
  const { locale } = context(form);
  const key = await currentCartKey(locale);
  const itemId = integer(form, 'order_item_id');
  if (itemId !== null) {
    await asMember(locale, paths.cart(locale), (front) => removeItem(front, key, itemId));
  }
  redirect(paths.cart(locale));
}

export async function chooseShipping(form: FormData): Promise<void> {
  const { locale } = context(form);
  const key = await currentCartKey(locale);
  const orderId = integer(form, 'order_id');
  const methodId = integer(form, 'shipping_method_id');
  if (orderId !== null && methodId !== null) {
    await asMember(locale, paths.cart(locale), (front) => front.carts.setShippingMethod(key, orderId, { shipping_method_id: methodId }));
  }
  redirect(paths.cart(locale));
}

export async function chooseAddress(form: FormData): Promise<void> {
  const { locale } = context(form);
  const key = await currentCartKey(locale);
  const addressId = integer(form, 'checkout_address_id');
  if (addressId !== null) {
    await asMember(locale, paths.cart(locale), (front) => front.carts.setCheckoutAddress(key, addressId));
  }
  redirect(paths.cart(locale));
}

/** Saves an address in the member's book, and uses it for the cart when the form came from there. */
export async function addAddress(form: FormData): Promise<void> {
  const { locale, back } = context(form);
  const forCart = form.get('for_cart') === '1';
  const key = forCart ? await cartKey() : null;
  await asMember(locale, back, async (front) => {
    const address = await front.checkoutAddresses.create({
      description: text(form, 'description') || `${text(form, 'first_name')} ${text(form, 'last_name')}`.trim(),
      first_name: text(form, 'first_name'),
      last_name: text(form, 'last_name'),
      business_name: text(form, 'business_name') || undefined,
      address_line1: text(form, 'address_line1'),
      address_line2: text(form, 'address_line2') || undefined,
      address_zipcode: text(form, 'address_zipcode'),
      address_city: text(form, 'address_city'),
      address_country: text(form, 'address_country'),
      mobile: text(form, 'mobile'),
    });
    if (key !== null && address.id) {
      await front.carts.setCheckoutAddress(key, address.id);
    }
  });
  redirect(back);
}

export async function deleteAddress(form: FormData): Promise<void> {
  const { locale } = context(form);
  const addressId = integer(form, 'checkout_address_id');
  if (addressId !== null) {
    await asMember(locale, paths.account(locale), (front) => front.checkoutAddresses.delete(addressId));
  }
  redirect(paths.account(locale));
}
