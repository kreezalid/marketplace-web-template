'use client';

import { loadStripe, type Stripe, type StripeCardElement, type StripeElementLocale } from '@stripe/stripe-js';
import { useRouter } from 'next/navigation';
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { checkoutErrorKey } from '@/lib/checkout';
import { confirmPayment, type PaymentStep, startPayment } from '@/lib/checkout-actions';
import { theme } from '@/theme.config';
import { buttonClass } from './forms';

/** How many times the bank may ask for 3-D Secure again before the payment is given up. */
const MAX_ACTION_ROUNDS = 3;

export type CardPaymentLabels = {
  card: string;
  pay: string;
  paying: string;
  javascript: string;
  /** Messages by key of `checkoutErrorKey()`. */
  errors: Record<string, string>;
};

/**
 * The card form. The card number is typed into Stripe's own field (Stripe Elements, in an
 * iframe): it goes to Stripe, never to this site or to the marketplace. The payment then
 * follows the Front API's steps through the Server Actions of lib/checkout-actions.ts:
 * start, confirm the SetupIntent with the card, confirm the payment, run 3-D Secure on this
 * page when the bank asks for it, confirm again.
 *
 * `children` are the form's other fields (the terms, the message to the sellers): they are
 * posted with the start of the payment.
 */
export function CardPayment({
  locale,
  publishableKey,
  labels,
  children,
}: {
  locale: string;
  publishableKey: string;
  labels: CardPaymentLabels;
  children: ReactNode;
}) {
  const router = useRouter();
  const mountPoint = useRef<HTMLDivElement>(null);
  const stripe = useRef<Stripe | null>(null);
  const card = useRef<StripeCardElement | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const message = (code: string) => labels.errors[checkoutErrorKey(code)] ?? labels.errors['checkout.errors.generic'] ?? code;

  useEffect(() => {
    let cancelled = false;
    let element: StripeCardElement | null = null;
    loadStripe(publishableKey)
      .then((instance) => {
        if (cancelled || instance === null || mountPoint.current === null) {
          return;
        }
        stripe.current = instance;
        element = instance.elements({ locale: locale as StripeElementLocale }).create('card', {
          style: {
            base: {
              color: theme.colors.ink,
              fontFamily: theme.font,
              fontSize: '16px',
              '::placeholder': { color: theme.colors.muted },
            },
            invalid: { color: '#b91c1c', iconColor: '#b91c1c' },
          },
        });
        element.on('ready', () => setReady(true));
        element.on('change', (event) => setError(event.error?.message ?? null));
        element.mount(mountPoint.current);
        card.current = element;
      })
      .catch(() => setError(message('service_unavailable')));
    return () => {
      cancelled = true;
      element?.destroy();
      card.current = null;
    };
    // The labels do not change while the page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publishableKey, locale]);

  function finish(step: PaymentStep, stripeMessage?: string) {
    if (step.status === 'placed' || step.status === 'signed_out') {
      // A full page load: the header's cart count changes with the page.
      window.location.assign(step.next);
      return;
    }
    setBusy(false);
    if (step.status === 'error') {
      setError(stripeMessage ?? message(step.code));
      if (step.code === 'checkout_blocked') {
        // The cart changed: the page shows what stops the payment now.
        router.refresh();
      }
      return;
    }
    setError(message('unknown'));
  }

  async function pay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || stripe.current === null || card.current === null) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      let step = await startPayment(new FormData(event.currentTarget));
      if (step.status === 'requires_payment_method') {
        const setup = await stripe.current.confirmCardSetup(step.clientSecret, { payment_method: { card: card.current } });
        const method = setup.setupIntent?.payment_method;
        if (setup.error || !method) {
          finish({ status: 'error', code: 'card_declined' }, setup.error?.message);
          return;
        }
        step = await confirmPayment(locale, typeof method === 'string' ? method : method.id);
      }
      // 3-D Secure, one challenge per seller's order. The server reads each payment again at
      // Stripe afterwards: what the challenge returned here is only used for its message.
      let stripeMessage: string | undefined;
      for (let round = 0; step.status === 'requires_action'; round++) {
        if (round === MAX_ACTION_ROUNDS || stripeMessage !== undefined) {
          step = { status: 'error', code: 'payment_incomplete' };
          break;
        }
        for (const clientSecret of step.clientSecrets) {
          const action = await stripe.current.handleNextAction({ clientSecret });
          stripeMessage ??= action.error?.message;
        }
        step = await confirmPayment(locale);
      }
      finish(step, stripeMessage);
    } catch {
      finish({ status: 'error', code: 'unknown' });
    }
  }

  return (
    <form onSubmit={pay} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {children}
      <div className="space-y-1">
        {/* Stripe's field carries its own accessible name: this is the visible one. */}
        <p className="text-sm font-medium">{labels.card}</p>
        <div ref={mountPoint} className="rounded-md border border-line bg-surface px-3 py-3" />
      </div>
      {error && (
        <p role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </p>
      )}
      <noscript>
        <p className="text-sm text-muted">{labels.javascript}</p>
      </noscript>
      <button type="submit" disabled={!ready || busy} aria-busy={busy} className={`${buttonClass} w-full disabled:opacity-60`}>
        {busy ? labels.paying : labels.pay}
      </button>
    </form>
  );
}
