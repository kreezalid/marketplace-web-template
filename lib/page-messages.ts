import { errorMessageKey, single } from './form-errors.ts';

const NOTICES = new Set(['confirm', 'sent', 'reset', 'activated']);

/** What a form page came back with, read from its query: an error to show, a notice, where to go next. */
export function formState(query: Record<string, string | string[] | undefined>) {
  const notice = single(query.notice);
  return {
    errorKey: errorMessageKey(single(query.error)),
    notice: notice !== undefined && NOTICES.has(notice) ? notice : undefined,
    next: single(query.next),
  };
}
