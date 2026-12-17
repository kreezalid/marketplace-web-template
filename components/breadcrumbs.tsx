import Link from 'next/link';
import type { Translate } from '@/lib/i18n';

export function Breadcrumbs({ items, t }: { items: { label: string; href?: string }[]; t: Translate }) {
  return (
    <nav aria-label={t('nav.breadcrumb')} className="mb-4 text-sm text-muted">
      <ol className="flex flex-wrap gap-x-2">
        {items.map((item, index) => (
          <li key={`${index}-${item.label}`} className="flex gap-x-2">
            {index > 0 && <span aria-hidden="true">/</span>}
            {item.href ? (
              <Link href={item.href} className="hover:text-ink">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
