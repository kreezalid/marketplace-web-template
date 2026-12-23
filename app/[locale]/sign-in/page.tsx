import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApiCall } from '@/components/api-call';
import { buttonClass, Field, FormContext, FormMessages, FormPage } from '@/components/forms';
import { signIn } from '@/lib/actions';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { safeNext, withQuery } from '@/lib/navigation';
import { formState } from '@/lib/page-messages';
import { paths } from '@/lib/paths';
import { getMember } from '@/lib/session';

export async function generateMetadata({ params }: PageProps<'/[locale]/sign-in'>): Promise<Metadata> {
  const { locale } = await params;
  return { title: getTranslator(locale as Locale)('auth.signInTitle'), robots: { index: false } };
}

export default async function SignInPage({ params, searchParams }: PageProps<'/[locale]/sign-in'>) {
  const locale = (await params).locale as Locale;
  const t = getTranslator(locale);
  const { errorKey, notice, next } = formState(await searchParams);
  const target = safeNext(next, paths.account(locale));
  if (await getMember(locale)) {
    redirect(target);
  }

  return (
    <FormPage title={t('auth.signInTitle')}>
      <FormMessages t={t} errorKey={errorKey} notice={notice} />
      <form action={signIn} className="space-y-4">
        <FormContext locale={locale} />
        <input type="hidden" name="next" value={target} />
        <Field label={t('auth.email')} name="email" type="email" required autoComplete="email" />
        <Field label={t('auth.password')} name="password" type="password" required autoComplete="current-password" />
        <button type="submit" className={`${buttonClass} w-full`}>
          {t('auth.signIn')}
        </button>
      </form>
      <ApiCall t={t} http="POST /front_api/v1/auth/login" sdk={`await front.auth.login({ email, password });`} />
      <p className="text-sm">
        <Link href={paths.forgotPassword(locale)} className="text-accent hover:underline">
          {t('auth.forgot')}
        </Link>
      </p>
      <p className="text-sm text-muted">
        {t('auth.noAccount')}{' '}
        <Link href={withQuery(paths.signUp(locale), { next: target })} className="font-medium text-accent hover:underline">
          {t('auth.createAccount')}
        </Link>
      </p>
    </FormPage>
  );
}
