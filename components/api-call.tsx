import { showApiCalls } from '@/lib/config';
import type { Translate } from '@/lib/i18n';
import { ApiSwitch } from './api-switch';

// The "Show the API calls" mode of the demo, off unless SHOW_API_CALLS is `true`. A
// checkbox in the layout and the `group/page` class on the body do the work; the only
// script keeps the checkbox checked from one page load to the next.

const TOGGLE_ID = 'show-api';

/** The switch, once per page, in the layout. */
export function ApiToggle({ t }: { t: Translate }) {
  if (!showApiCalls()) {
    return null;
  }
  return (
    <label
      htmlFor={TOGGLE_ID}
      className="fixed right-4 bottom-4 z-30 flex cursor-pointer items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-paper shadow-lg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
    >
      <ApiSwitch id={TOGGLE_ID} />
      {t('api.toggle')}
    </label>
  );
}

/** What feeds the block it is placed in: the SDK call, and the Front API request behind it. */
export function ApiCall({ sdk, http, t }: { sdk: string; http: string; t: Translate }) {
  if (!showApiCalls()) {
    return null;
  }
  // `w-0 min-w-full`: a long call wraps in its block instead of widening the page.
  return (
    <aside aria-label={t('api.label')} className="my-3 hidden w-0 min-w-full rounded-lg bg-ink px-4 py-3 text-left font-mono text-xs leading-relaxed wrap-anywhere text-paper group-has-[#show-api:checked]/page:block">
      <p className="opacity-60">{http}</p>
      <pre className="font-mono whitespace-pre-wrap">{sdk}</pre>
    </aside>
  );
}
