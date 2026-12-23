import type { Metadata } from 'next';
import Link from 'next/link';
import { ApiCall } from '@/components/api-call';
import { buttonClass, Field, FormContext, FormMessages, FormPage } from '@/components/forms';
import { resetPassword } from '@/lib/actions';
import { single } from '@/lib/form-errors';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { formState } from '@/lib/page-messages';
import { paths } from '@/lib/paths';

export async function generateMetadata({ params }: PageProps<'/[locale]/reset-password'>): Promise<Metadata> {
  const { locale } = await params;
  // The address carries a token: never indexed, never sent to another site.
  return { title: getTranslator(locale as Locale)('auth.resetTitle'), robots: { index: false }, referrer: 'no-referrer' };
}

/** Where the marketplace's password reset email leads, with `token` and `email` in the query. */
export default async function ResetPasswordPage({ params, searchParams }: PageProps<'/[locale]/reset-password'>) {
  const locale = (await params).locale as Locale;
  const t = getTranslator(locale);
  const query = await searchParams;
  const { errorKey } = formState(query);
  const token = single(query.token) ?? '';
  const email = single(query.email) ?? '';

  return (
    <FormPage title={t('auth.resetTitle')}>
      <FormMessages t={t} errorKey={errorKey} />
      {token === '' ? (
        <p className="text-sm">
          {t('auth.missingToken')}{' '}
          <Link href={paths.forgotPassword(locale)} className="text-accent hover:underline">
            {t('auth.forgot')}
          </Link>
        </p>
      ) : (
        <form action={resetPassword} className="space-y-4">
          <FormContext locale={locale} />
          <input type="hidden" name="token" value={token} />
          <Field label={t('auth.email')} name="email" type="email" required autoComplete="email" defaultValue={email} />
          <Field
            label={t('auth.newPassword')}
            name="password"
            type="password"
            required
            autoComplete="new-password"
            minLength={8}
            maxLength={64}
            hint={t('auth.passwordHint')}
          />
          <button type="submit" className={`${buttonClass} w-full`}>
            {t('auth.savePassword')}
          </button>
        </form>
      )}
      <ApiCall t={t} http="POST /front_api/v1/account/reset-password" sdk={`await front.account.resetPassword({ token, email, password });`} />
    </FormPage>
  );
}
