'use server';

import { AuthenticationError, type Checkout, type FrontClient, KreezalidError, NotFoundError, ValidationError } from '@kreezalid/sdk/front';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cartKey } from './cart.ts';
import { checkoutBody, orderIds } from './checkout.ts';
import { defaultLocale, type Locale } from './i18n.ts';
import { formLocale, withQuery } from './navigation.ts';
import { paths } from './paths.ts';
import { CART_COOKIE, memberClient } from './session.ts';

// The payment of a cart, in three calls to the Front API: start (terms accepted, SetupIntent
// created), confirm with the card Stripe.js collected, and confirm again after 3-D Secure.
// The browser holds the card form; these actions hold the member's token, which the
// browser never sees. Each answers with the next step for the payment form to take.

export type PaymentStep =
  /** Every order is placed: go to `next`, the confirmation page. */
  | { status: 'placed'; next: string }
  /** Collect the card with `stripe.confirmCardSetup(clientSecret)`, then confirm. */
  | { status: 'requires_payment_method'; clientSecret: string }
  /** Run `stripe.handleNextAction()` for each secret, then confirm without a card. */
  | { status: 'requires_action'; clientSecrets: string[] }
  /** Nothing was paid; `code` says why, for a message (lib/checkout.ts, checkoutErrorKey). */
  | { status: 'error'; code: string }
  /** The session ended: sign in again, then come back to `next`. */
  | { status: 'signed_out'; next: string };

/** The cart is paid and closed: the next cart starts empty. */
async function placed(locale: Locale, checkout: Checkout): Promise<PaymentStep> {
  (await cookies()).delete(CART_COOKIE);
  const ids = orderIds(checkout.orders).join(',');
  return { status: 'placed', next: withQuery(paths.checkoutComplete(locale), { orders: ids || undefined }) };
}

/** What the API's refusal means for the buyer. */
function failure(locale: Locale, error: unknown): PaymentStep {
  if (error instanceof AuthenticationError) {
    return { status: 'signed_out', next: withQuery(paths.signIn(locale), { next: paths.checkout(locale) }) };
  }
  if (error instanceof ValidationError) {
    // A refused term names its field (`accept_terms`, `accept_seller_terms`).
    return { status: 'error', code: error.errors[0]?.field ?? error.code };
  }
  if (error instanceof KreezalidError && error.code === 'payment_failed') {
    // One failure per order; the first says why: `card_declined`, `payment_incomplete`…
    const failures = (error.body as { failures?: { code?: string }[] } | null)?.failures;
    return { status: 'error', code: failures?.[0]?.code ?? error.code };
  }
  if (error instanceof NotFoundError) {
    return { status: 'error', code: 'cart_missing' };
  }
  return { status: 'error', code: error instanceof KreezalidError ? error.code : 'unknown' };
}

async function withCart(locale: Locale, call: (front: FrontClient, key: string) => Promise<PaymentStep>): Promise<PaymentStep> {
  const key = await cartKey();
  if (key === null) {
    return { status: 'error', code: 'cart_missing' };
  }
  const front = await memberClient(locale, { writable: true });
  try {
    return await call(front, key);
  } catch (error) {
    return failure(locale, error);
  }
}

/**
 * Starts the payment with the buyer's answers to the terms. A cart with nothing to pay is
 * placed at once; otherwise the answer carries the SetupIntent secret for Stripe.js.
 */
export async function startPayment(form: FormData): Promise<PaymentStep> {
  const locale = formLocale(form.get('locale'), defaultLocale);
  return withCart(locale, async (front, key) => {
    const checkout = await front.checkout.start(key, checkoutBody(form));
    if (checkout.status === 'placed') {
      return placed(locale, checkout);
    }
    const secret = checkout.payment?.setup_intent_client_secret;
    return secret ? { status: 'requires_payment_method', clientSecret: secret } : { status: 'error', code: 'unknown' };
  });
}

/**
 * Pays with the card Stripe.js collected (`pm_…`), or, without one, reads again at Stripe
 * the payments that went through 3-D Secure. Sending it twice never charges twice.
 */
export async function confirmPayment(localeValue: string, paymentMethod?: string): Promise<PaymentStep> {
  const locale = formLocale(localeValue, defaultLocale);
  return withCart(locale, async (front, key) => {
    const checkout = await front.checkout.confirm(key, paymentMethod ? { payment_method: paymentMethod } : {});
    if (checkout.status === 'placed') {
      return placed(locale, checkout);
    }
    if (checkout.status === 'requires_action') {
      const secrets = (checkout.payments ?? []).map((payment) => payment.client_secret).filter((secret): secret is string => !!secret);
      return { status: 'requires_action', clientSecrets: secrets };
    }
    return { status: 'error', code: 'unknown' };
  });
}

/**
 * The checkout form of a cart with nothing to pay: posted without JavaScript, it places
 * the orders and goes to the confirmation page, or comes back with the reason.
 */
export async function placeFreeOrder(form: FormData): Promise<void> {
  const locale = formLocale(form.get('locale'), defaultLocale);
  const step = await startPayment(form);
  switch (step.status) {
    case 'placed':
    case 'signed_out':
      redirect(step.next);
    case 'error':
      redirect(withQuery(paths.checkout(locale), { error: step.code }));
    default:
      // Something is left to pay after all: the page shows the card form.
      redirect(paths.checkout(locale));
  }
}
