import type { Metadata } from 'next';
import { ApiCall } from '@/components/api-call';
import { buttonClass, Field, FormContext, FormMessages, FormPage } from '@/components/forms';
import { requestPasswordReset } from '@/lib/actions';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { formState } from '@/lib/page-messages';

export async function generateMetadata({ params }: PageProps<'/[locale]/forgot-password'>): Promise<Metadata> {
  const { locale } = await params;
  return { title: getTranslator(locale as Locale)('auth.forgotTitle'), robots: { index: false } };
}

export default async function ForgotPasswordPage({ params, searchParams }: PageProps<'/[locale]/forgot-password'>) {
  const locale = (await params).locale as Locale;
  const t = getTranslator(locale);
  const { errorKey, notice } = formState(await searchParams);

  return (
    <FormPage title={t('auth.forgotTitle')}>
      <FormMessages t={t} errorKey={errorKey} notice={notice} />
      <p className="text-sm text-muted">{t('auth.forgotText')}</p>
      <form action={requestPasswordReset} className="space-y-4">
        <FormContext locale={locale} />
        <Field label={t('auth.email')} name="email" type="email" required autoComplete="email" />
        <button type="submit" className={`${buttonClass} w-full`}>
          {t('auth.sendLink')}
        </button>
      </form>
      <ApiCall t={t} http="POST /front_api/v1/account/forgot-password" sdk={`await front.account.requestPasswordReset({ email });`} />
    </FormPage>
  );
}
