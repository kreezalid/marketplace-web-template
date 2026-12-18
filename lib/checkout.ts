// What the checkout pages and actions share, without Next.js, so that it can be tested.

/** A piece of a label: text, or text linking to `href`. */
export type LabelPart = { text: string; href?: string };

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === '#') {
      const code = entity[1] === 'x' || entity[1] === 'X' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[entity.toLowerCase()] ?? match;
  });
}

/** An `http(s)` address, resolved against the marketplace for a relative link; null for anything else. */
export function safeHref(href: string, base: string): string | null {
  try {
    const url = new URL(decode(href.trim()), `${base.replace(/\/+$/, '')}/`);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * The checkbox label of the marketplace's terms, as text and links. The back office lets
 * the marketplace write it in HTML, usually with a link to its terms; only the text and the
 * `http(s)` links are kept, never the markup, so the label cannot run a script on this site.
 */
export function labelParts(html: string | null | undefined, base: string): LabelPart[] {
  if (!html) {
    return [];
  }
  const parts: LabelPart[] = [];
  const push = (text: string, href?: string) => {
    const clean = decode(text.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ');
    if (clean.trim() === '') {
      if (clean !== '' && parts.length > 0) {
        parts.push({ text: ' ' });
      }
      return;
    }
    parts.push(href ? { text: clean, href } : { text: clean });
  };
  const link = /<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi;
  let last = 0;
  for (let match = link.exec(html); match !== null; match = link.exec(html)) {
    push(html.slice(last, match.index));
    const href = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(match[1] ?? '');
    const target = href ? safeHref(href[1] ?? href[2] ?? href[3] ?? '', base) : null;
    push(match[2] ?? '', target ?? undefined);
    last = match.index + match[0].length;
  }
  push(html.slice(last));
  // Trim the outer spaces of the whole label.
  if (parts.length > 0) {
    const first = parts[0] as LabelPart;
    const end = parts[parts.length - 1] as LabelPart;
    first.text = first.text.trimStart();
    end.text = end.text.trimEnd();
  }
  return parts.filter((part) => part.text !== '');
}

/** What the buyer sends with the payment, read from the checkout form. */
export function checkoutBody(form: FormData): { accept_terms?: boolean; accept_seller_terms?: number[]; message?: string } {
  const sellers = form
    .getAll('accept_seller_terms')
    .map((value) => Number(value))
    .filter((id) => Number.isInteger(id) && id > 0);
  const message = form.get('message');
  return {
    ...(form.get('accept_terms') === '1' ? { accept_terms: true } : {}),
    ...(sellers.length > 0 ? { accept_seller_terms: sellers } : {}),
    ...(typeof message === 'string' && message.trim() !== '' ? { message: message.trim().slice(0, 2000) } : {}),
  };
}

/** The ids of the orders a payment placed, for the confirmation page's address: `12,13`. */
export function orderIds(orders: { id?: number }[] | undefined): number[] {
  return (orders ?? []).map((order) => order.id).filter((id): id is number => Number.isInteger(id) && (id as number) > 0);
}

/** The `orders` query of the confirmation page, back to ids; at most 20, numbers only. */
export function parseOrderIds(value: string | string[] | undefined): number[] {
  const text = Array.isArray(value) ? value.join(',') : (value ?? '');
  const ids = text
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((id) => Number.isInteger(id) && id > 0);
  return [...new Set(ids)].slice(0, 20);
}

/**
 * The message key of a failed checkout: what the API answered (`checkout_blocked`, a
 * refused term, a refused card) or what Stripe.js reported.
 */
export function checkoutErrorKey(code: string | undefined): string {
  switch (code) {
    case 'accept_terms':
    case 'accept_seller_terms':
    case 'checkout_blocked':
    case 'card_declined':
    case 'payment_incomplete':
    case 'payment_in_progress':
    case 'service_unavailable':
    case 'rate_limited':
      return `checkout.errors.${code}`;
    case 'payment_failed':
      return 'checkout.errors.card_declined';
    default:
      return 'checkout.errors.generic';
  }
}

const STATUSES = new Set([
  'draft',
  'pending',
  'new',
  'accepted',
  'service_provided',
  'shipped',
  'customer_confirmed',
  'supplier_confirmed',
  'declined',
  'completed',
  'failed',
  'canceled',
  'error',
]);

/** The message key of an order's status, as the buyer reads it. */
export function orderStatusKey(status: string | undefined): string {
  return status !== undefined && STATUSES.has(status) ? `orders.status.${status}` : 'orders.status.unknown';
}
