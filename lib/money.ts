/**
 * An amount the API computed, written for people. The template never computes a price: it
 * shows the cart's own amounts, in its currency, with the conventions of the page's language.
 */
export function formatMoney(amount: number | string | null | undefined, currency: string | null | undefined, locale: string): string {
  const value = typeof amount === 'string' ? Number(amount) : amount;
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '';
  }
  if (!currency) {
    return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  }
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
}
