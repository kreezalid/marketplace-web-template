import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApiCall } from '@/components/api-call';
import { buttonClass, Field, FormContext, FormMessages, FormPage } from '@/components/forms';
import { signUp } from '@/lib/actions';
import type { Locale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { safeNext, withQuery } from '@/lib/navigation';
import { formState } from '@/lib/page-messages';
import { paths } from '@/lib/paths';
import { getMember } from '@/lib/session';

export async function generateMetadata({ params }: PageProps<'/[locale]/sign-up'>): Promise<Metadata> {
  const { locale } = await params;
  return { title: getTranslator(locale as Locale)('auth.signUpTitle'), robots: { index: false } };
}

export default async function SignUpPage({ params, searchParams }: PageProps<'/[locale]/sign-up'>) {
  const locale = (await params).locale as Locale;
  const t = getTranslator(locale);
  const { errorKey, next } = formState(await searchParams);
  const target = safeNext(next, paths.account(locale));
  if (await getMember(locale)) {
    redirect(target);
  }

  return (
    <FormPage title={t('auth.signUpTitle')}>
      <FormMessages t={t} errorKey={errorKey} />
      <form action={signUp} className="space-y-4">
        <FormContext locale={locale} />
        <input type="hidden" name="next" value={target} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('auth.firstName')} name="first_name" required autoComplete="given-name" />
          <Field label={t('auth.lastName')} name="last_name" required autoComplete="family-name" />
        </div>
        <Field label={t('auth.email')} name="email" type="email" required autoComplete="email" />
        <Field
          label={t('auth.password')}
          name="password"
          type="password"
          required
          autoComplete="new-password"
          minLength={8}
          maxLength={64}
          hint={t('auth.passwordHint')}
        />
        <button type="submit" className={`${buttonClass} w-full`}>
          {t('auth.signUp')}
        </button>
      </form>
      <ApiCall t={t} http="POST /front_api/v1/account/create" sdk={`await front.account.create({ email, password, first_name, last_name, lang: '${locale}' });`} />
      <ApiCall t={t} http="POST /front_api/v1/auth/login" sdk={`await front.auth.login({ email, password });`} />
      <p className="text-sm text-muted">
        {t('auth.haveAccount')}{' '}
        <Link href={withQuery(paths.signIn(locale), { next: target })} className="font-medium text-accent hover:underline">
          {t('auth.signIn')}
        </Link>
      </p>
    </FormPage>
  );
}
