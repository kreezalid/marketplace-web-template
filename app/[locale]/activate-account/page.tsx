import type { Metadata } from 'next';
import { ApiCall } from '@/components/api-call';
import { buttonClass, FormContext, FormMessages, FormPage } from '@/components/forms';
import { activateAccount } from '@/lib/actions';
import { single } from '@/lib/form-errors';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { formState } from '@/lib/page-messages';

export async function generateMetadata({ params }: PageProps<'/[locale]/activate-account'>): Promise<Metadata> {
  const { locale } = await params;
  return { title: getTranslator(locale as Locale)('auth.activateTitle'), robots: { index: false }, referrer: 'no-referrer' };
}

/**
 * Where the marketplace's confirmation email leads, with `token` in the query. The account
 * is activated by a button, not by opening the page: mail scanners open links before the
 * member does, and would use the single-use token up.
 */
export default async function ActivateAccountPage({ params, searchParams }: PageProps<'/[locale]/activate-account'>) {
  const locale = (await params).locale as Locale;
  const t = getTranslator(locale);
  const query = await searchParams;
  const { errorKey } = formState(query);
  const token = single(query.token) ?? '';

  return (
    <FormPage title={t('auth.activateTitle')}>
      <FormMessages t={t} errorKey={errorKey} />
      {token === '' ? (
        <p className="text-sm">{t('auth.missingToken')}</p>
      ) : (
        <form action={activateAccount} className="space-y-4">
          <FormContext locale={locale} />
          <input type="hidden" name="token" value={token} />
          <p className="text-sm text-muted">{t('auth.activateText')}</p>
          <button type="submit" className={`${buttonClass} w-full`}>
            {t('auth.activate')}
          </button>
        </form>
      )}
      <ApiCall t={t} http="POST /front_api/v1/account/activate" sdk={`await front.account.activate({ token });`} />
    </FormPage>
  );
}
