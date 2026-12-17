import type { Pagination as PageInfo } from '@kreezalid/sdk/front';
import Link from 'next/link';
import type { Translate } from '@/lib/i18n';
import { href, type SearchState } from '@/lib/search-params';

export function Pagination({ path, state, page, t }: { path: string; state: SearchState; page: PageInfo; t: Translate }) {
  const count = page.pageCount ?? 1;
  if (count <= 1) {
    return null;
  }
  const current = page.currentPage ?? state.page;
  const link = 'rounded-md border border-line bg-surface px-3 py-2 hover:border-accent';
  return (
    <nav aria-label={t('pagination.label')} className="mt-8 flex items-center justify-center gap-3 text-sm">
      {page.prevPage && (
        <Link href={href(path, { ...state, page: current - 1 })} rel="prev" className={link}>
          {t('pagination.previous')}
        </Link>
      )}
      <span className="text-muted">{t('pagination.page', { page: current, count })}</span>
      {page.nextPage && (
        <Link href={href(path, { ...state, page: current + 1 })} rel="next" className={link}>
          {t('pagination.next')}
        </Link>
      )}
    </nav>
  );
}
