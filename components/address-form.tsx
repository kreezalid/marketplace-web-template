import { addAddress } from '@/lib/actions';
import { countryOptions } from '@/lib/countries';
import type { Locale, Translate } from '@/lib/i18n';
import { buttonClass, Field, FormContext, inputClass } from './forms';

/** A new address for the member's book; from the cart, it also becomes the cart's address. */
export function AddressForm({ locale, t, back, forCart, defaultCountry }: {
  locale: Locale;
  t: Translate;
  back: string;
  forCart: boolean;
  defaultCountry?: string;
}) {
  return (
    <form action={addAddress} className="space-y-4">
      <FormContext locale={locale} back={back} />
      {forCart && <input type="hidden" name="for_cart" value="1" />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('address.firstName')} name="first_name" required autoComplete="given-name" />
        <Field label={t('address.lastName')} name="last_name" required autoComplete="family-name" />
      </div>
      <Field label={t('address.company')} name="business_name" autoComplete="organization" />
      <Field label={t('address.line1')} name="address_line1" required autoComplete="address-line1" />
      <Field label={t('address.line2')} name="address_line2" autoComplete="address-line2" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('address.zipcode')} name="address_zipcode" required autoComplete="postal-code" />
        <Field label={t('address.city')} name="address_city" required autoComplete="address-level2" />
      </div>
      <div className="space-y-1">
        <label htmlFor="field-address_country" className="block text-sm font-medium">
          {t('address.country')}
        </label>
        <select id="field-address_country" name="address_country" required autoComplete="country" defaultValue={defaultCountry ?? ''} className={inputClass}>
          <option value="" disabled />
          {countryOptions(locale).map((country) => (
            <option key={country.code} value={country.code}>
              {country.name}
            </option>
          ))}
        </select>
      </div>
      <Field label={t('address.mobile')} name="mobile" type="tel" required autoComplete="tel" />
      <Field label={t('address.description')} name="description" />
      <button type="submit" className={buttonClass}>
        {t('account.add')}
      </button>
    </form>
  );
}

/** An address on a few lines, as on a parcel. */
export function AddressLines({ address, locale }: {
  address: {
    first_name?: string | null;
    last_name?: string | null;
    business_name?: string | null;
    address_line1?: string | null;
    address_line2?: string | null;
    address_zipcode?: string | null;
    address_city?: string | null;
    address_country?: string | null;
  };
  locale: Locale;
}) {
  const names = new Intl.DisplayNames([locale], { type: 'region' });
  let country = address.address_country ?? '';
  try {
    country = country ? (names.of(country.toUpperCase()) ?? country) : '';
  } catch {
    // Not a country code: shown as stored.
  }
  const lines = [
    [address.first_name, address.last_name].filter(Boolean).join(' '),
    address.business_name,
    address.address_line1,
    address.address_line2,
    [address.address_zipcode, address.address_city].filter(Boolean).join(' '),
    country,
  ].filter((line): line is string => Boolean(line));
  return (
    <address className="text-sm not-italic">
      {lines.map((line) => (
        <span key={line} className="block">
          {line}
        </span>
      ))}
    </address>
  );
}
