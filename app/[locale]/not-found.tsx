import { headers } from 'next/headers';
import Link from 'next/link';
import { defaultLocale, isLocale, PATHNAME_HEADER } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { paths } from '@/lib/paths';

// A not-found page receives no params: the locale is read from the path proxy.ts passed on.
export default async function NotFound() {
  const segment = (await headers()).get(PATHNAME_HEADER)?.split('/')[1];
  const locale = isLocale(segment) ? segment : defaultLocale;
  const t = getTranslator(locale);
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{t('errors.notFoundTitle')}</h1>
      <p className="mt-3 text-muted">{t('errors.notFoundText')}</p>
      <Link href={paths.home(locale)} className="mt-6 inline-block rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-on-accent">
        {t('errors.backHome')}
      </Link>
    </div>
  );
}
