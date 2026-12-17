import type { ReactNode } from 'react';
import type { Translate } from '@/lib/i18n';

// Plain HTML forms posted to Server Actions: they work before, and without, JavaScript.

export const inputClass = 'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm';
export const buttonClass = 'rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90';
export const secondaryButtonClass = 'rounded-md border border-line bg-surface px-3 py-1.5 text-sm hover:border-ink';

export function Field({
  label,
  name,
  type = 'text',
  required = false,
  autoComplete,
  defaultValue,
  hint,
  minLength,
  maxLength,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  defaultValue?: string;
  hint?: string;
  minLength?: number;
  maxLength?: number;
}) {
  const id = `field-${name}`;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        minLength={minLength}
        maxLength={maxLength}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={inputClass}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** The hidden fields every action reads: the page's language, and where to come back. */
export function FormContext({ locale, back }: { locale: string; back?: string }) {
  return (
    <>
      <input type="hidden" name="locale" value={locale} />
      {back && <input type="hidden" name="back" value={back} />}
    </>
  );
}

export function Notice({ tone, children }: { tone: 'info' | 'error'; children: ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-md border px-4 py-3 text-sm ${tone === 'error' ? 'border-red-300 bg-red-50 text-red-900' : 'border-line bg-surface'}`}
    >
      {children}
    </p>
  );
}

/** The message of a form's `?error=` or `?notice=`, when the page came back with one. */
export function FormMessages({ t, errorKey, notice }: { t: Translate; errorKey: string | null; notice?: string }) {
  return (
    <>
      {errorKey && <Notice tone="error">{t(errorKey)}</Notice>}
      {notice && <Notice tone="info">{t(`notices.${notice}`)}</Notice>}
    </>
  );
}

/** A page with one form, centred: sign-in, sign-up, password. */
export function FormPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {children}
    </div>
  );
}
