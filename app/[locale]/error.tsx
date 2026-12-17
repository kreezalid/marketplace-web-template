'use client';

import { useParams } from 'next/navigation';
import { defaultLocale, isLocale } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const segment = useParams<{ locale: string }>().locale;
  const t = getTranslator(isLocale(segment) ? segment : defaultLocale);
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{t('errors.errorTitle')}</h1>
      <p className="mt-3 text-muted">{t('errors.errorText')}</p>
      <button type="button" onClick={reset} className="mt-6 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-on-accent">
        {t('errors.retry')}
      </button>
    </div>
  );
}
