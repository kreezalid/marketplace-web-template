/**
 * The message key of an error code a form came back with (`?error=<code>`): the API's code
 * (`invalid_credentials`) or the code of the field it refused (`already_used`, `minLength`).
 * Codes without a message of their own share the generic one.
 */
export function errorMessageKey(code: string | undefined): string | null {
  if (!code) {
    return null;
  }
  switch (code) {
    case 'invalid_credentials':
    case 'already_used':
    case 'blocked_domain':
    case 'expired':
    case 'rate_limited':
      return `formErrors.${code}`;
    // The site is not connected to the marketplace's accounts: see lib/setup.ts.
    case 'storefront_key_missing':
    case 'external_access_disabled':
    case 'invalid_storefront_key':
    case 'invalid_server_secret':
    case 'storefront_closed':
      return 'formErrors.not_connected';
    case 'minLength':
    case 'maxLength':
    case 'password':
      return 'formErrors.password';
    case 'invalid':
    case 'invalid_token':
      return 'formErrors.token';
    case 'shipping_method_id':
    case 'shipping_method':
      return 'formErrors.shipping';
    case '_required':
    case 'required':
      return 'formErrors.address';
    default:
      return 'formErrors.generic';
  }
}

/** A query value as one string: Next.js gives an array when the key is repeated. */
export function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
