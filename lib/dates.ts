/** A Unix timestamp of the API (seconds), as a date in the page's language; empty without one. */
export function formatDate(timestamp: number | null | undefined, locale: string): string {
  return timestamp ? new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(timestamp * 1000)) : '';
}
