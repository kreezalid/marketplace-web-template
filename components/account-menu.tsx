'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/**
 * The signed-in member's menu in the header. A plain `<details>`: it opens without
 * JavaScript. The key closes it when the visitor goes to another page, since the header
 * stays in place between pages.
 */
export function AccountMenu({ name, initials, label, links, children }: {
  name: string;
  initials: string;
  label: string;
  links: { href: string; label: string }[];
  /** The sign-out form, rendered on the server. */
  children: ReactNode;
}) {
  return (
    <details key={usePathname()} className="group/menu relative">
      <summary aria-label={`${label}: ${name}`} className="flex cursor-pointer list-none items-center gap-2 hover:text-accent [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-accent text-xs font-semibold text-on-accent">
          {initials}
        </span>
        <span className="hidden max-w-32 truncate font-medium sm:inline">{name}</span>
        <span aria-hidden="true" className="text-xs text-muted transition-transform group-open/menu:rotate-180">
          ▾
        </span>
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-52 rounded-lg border border-line bg-surface py-2 shadow-lg">
        <ul>
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="block px-4 py-2 hover:bg-paper">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-2 border-t border-line pt-2">{children}</div>
      </div>
    </details>
  );
}
