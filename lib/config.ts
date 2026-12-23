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
 * What tells the Front API which front calls: the storefront key, and the server secret
 * when the site runs on a server it controls. Without a key, the server's calls look like
 * the marketplace's own pages, which is enough for the public catalog; a member's token
 * needs the key.
 */
export function storefrontOptions(): { storefrontKey?: string; serverSecret?: string } {
  const key = process.env.KREEZALID_STOREFRONT_KEY?.trim();
  const secret = process.env.KREEZALID_SERVER_SECRET?.trim();
  return {
    ...(key ? { storefrontKey: key } : {}),
    // The secret goes with the key only: alone, the API ignores it.
    ...(key && secret ? { serverSecret: secret } : {}),
  };
}

/**
 * The member group new members join, on a marketplace that has several (sellers and buyers,
 * for instance). The Front API gives no group to an account created without one.
 */
export function signupGroupId(): number | undefined {
  const value = process.env.KREEZALID_SIGNUP_GROUP_ID?.trim();
  if (!value) {
    return undefined;
  }
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('KREEZALID_SIGNUP_GROUP_ID must be the id of a member group, a whole number.');
  }
  return id;
}

/**
 * The visitor's IP address, for the API to count their sign-in attempts and requests apart
 * from other visitors'. It is read from a header only where a proxy you trust writes it:
 * on Vercel, `x-forwarded-for`; elsewhere, the header named by `VISITOR_IP_HEADER`
 * (`x-real-ip` behind most reverse proxies). Without one, every visitor shares the server's
 * limits, which is safe but strict.
 */
export function visitorIp(header: (name: string) => string | null): string | undefined {
  const name = process.env.VISITOR_IP_HEADER?.trim() || (process.env.VERCEL ? 'x-forwarded-for' : '');
  if (name === '') {
    return undefined;
  }
  // A proxy appends the address it saw: the first one is the visitor's.
  const value = header(name)?.split(',')[0]?.trim();
  return value ? value : undefined;
}

/** Whether `/setup` answers: on a developer's computer, or where SHOW_SETUP is `true`. */
export function showSetup(): boolean {
  return process.env.NODE_ENV === 'development' || process.env.SHOW_SETUP?.trim() === 'true';
}

/** Whether the pages can show the Front API call behind each block, for a demo: see components/api-call.tsx. */
export function showApiCalls(): boolean {
  return process.env.SHOW_API_CALLS?.trim() === 'true';
}

/** Seconds a catalog response is reused before the API is asked again, in the background. */
export const CATALOG_REVALIDATE = 60;

/** Seconds past which a catalog response is never shown, even to the first visitor of a page. */
export const CATALOG_MAX_AGE = 300;
