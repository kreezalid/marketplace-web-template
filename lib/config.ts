// Read on the server only: none of these values reaches the browser.

export function marketplaceUrl(): string {
  const url = process.env.KREEZALID_MARKETPLACE_URL?.trim();
  if (!url) {
    throw new Error('KREEZALID_MARKETPLACE_URL is not set. Copy .env.example to .env.local and set the address of your marketplace.');
  }
  return url.replace(/\/+$/, '');
}

/** Address of this site, for canonical URLs, `hreflang` links and the sitemap. */
export function siteUrl(): string {
  const configured = process.env.SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : 'http://localhost:3000';
}

/**
 * Headers that tell the Front API which front calls it. Without a storefront key, the
 * server's calls look like the marketplace's own pages, which is enough for the public
 * catalog; signing in (a member's token) needs the key.
 */
export function storefrontHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const key = process.env.KREEZALID_STOREFRONT_KEY?.trim();
  const secret = process.env.KREEZALID_SERVER_SECRET?.trim();
  if (key) {
    headers['X-Storefront-Key'] = key;
  }
  if (key && secret) {
    // With the secret and no visitor address, the call counts against the storefront
    // key's own limit instead of the limit of the server's IP address.
    headers['X-Storefront-Secret'] = secret;
  }
  return headers;
}

/** Seconds a catalog response is reused before the API is asked again. */
export const CATALOG_REVALIDATE = 60;
