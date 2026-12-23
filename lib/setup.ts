import { FrontClient, KreezalidError } from '@kreezalid/sdk/front';
import { marketplaceUrl, signupGroupId, storefrontOptions } from './config.ts';

export type SetupCheck = {
  title: string;
  /** `missing` stops something from working; `optional` does not. */
  state: 'ok' | 'missing' | 'optional';
  detail: string;
};

const KEY_SCREEN = 'Settings › API › Front API, in the back office';

/** What to do about the code a refused call came back with. */
function advice(error: unknown): string {
  const code = error instanceof KreezalidError ? error.code : '';
  switch (code) {
    case 'external_access_disabled':
      return 'The marketplace does not open its Front API to other sites. Ask support@kreezalid.com to open it.';
    case 'invalid_storefront_key':
      return `KREEZALID_STOREFRONT_KEY is unknown or revoked. Generate one under ${KEY_SCREEN}.`;
    case 'invalid_server_secret':
      return `KREEZALID_SERVER_SECRET was replaced or revoked. Generate one under ${KEY_SCREEN}.`;
    case 'storefront_closed':
      return 'The marketplace is closed to the public: only a storefront key opens its Front API.';
    default:
      return `The marketplace did not answer as expected: ${error instanceof Error ? error.message : 'unknown error'}`;
  }
}

/** Checks what this site is connected to, one step after the other. */
export async function checkSetup(fetcher: typeof fetch = fetch): Promise<SetupCheck[]> {
  const checks: SetupCheck[] = [];
  let baseUrl: string;
  try {
    baseUrl = marketplaceUrl();
  } catch (error) {
    return [{ title: 'Marketplace', state: 'missing', detail: (error as Error).message }];
  }
  const { storefrontKey, serverSecret } = storefrontOptions();

  try {
    const result = await new FrontClient({ baseUrl, fetch: fetcher, storefrontKey }).catalog.search({ limit: 1 });
    const count = result.pagination?.totalResultsCount ?? result.listings.length;
    checks.push({ title: 'Catalog', state: 'ok', detail: `${baseUrl} answers, with ${count} listing(s) online.` });
    if (storefrontKey) {
      checks.push({ title: 'Members, cart and orders', state: 'ok', detail: 'The storefront key is accepted.' });
    } else {
      checks.push({
        title: 'Members, cart and orders',
        state: 'missing',
        detail: `Set KREEZALID_STOREFRONT_KEY: nobody can sign in without it. Generate it under ${KEY_SCREEN}.`,
      });
    }
  } catch (error) {
    checks.push({ title: storefrontKey ? 'Storefront key' : 'Catalog', state: 'missing', detail: advice(error) });
    return checks;
  }

  if (storefrontKey && serverSecret) {
    try {
      await new FrontClient({ baseUrl, fetch: fetcher, storefrontKey, serverSecret }).catalog.search({ limit: 1 });
      checks.push({ title: 'Server secret', state: 'ok', detail: 'Each visitor has their own rate limit.' });
    } catch (error) {
      checks.push({ title: 'Server secret', state: 'missing', detail: advice(error) });
    }
  } else {
    checks.push({
      title: 'Server secret',
      state: 'optional',
      detail: 'Set KREEZALID_SERVER_SECRET before you open the site: without it, all your visitors share one rate limit.',
    });
  }

  try {
    const group = signupGroupId();
    checks.push(
      group
        ? { title: 'Member group', state: 'ok', detail: `New members join group ${group}.` }
        : {
            title: 'Member group',
            state: 'optional',
            detail: 'Set KREEZALID_SIGNUP_GROUP_ID to the id of your buyers’ group (Settings › Users › Groups). Without it, new members belong to no group.',
          },
    );
  } catch (error) {
    checks.push({ title: 'Member group', state: 'missing', detail: (error as Error).message });
  }

  checks.push({
    title: 'Card payment',
    state: 'optional',
    detail:
      'This page cannot check it. Paying needs Stripe Connect, with Custom accounts, connected in the back office, and sellers verified by Stripe. Until then, everything works up to the payment page, which says what is missing.',
  });
  return checks;
}
