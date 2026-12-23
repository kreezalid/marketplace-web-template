import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { showSetup } from '@/lib/config';
import { checkSetup, type SetupCheck } from '@/lib/setup';

export const metadata: Metadata = { title: 'Setup', robots: { index: false } };

const LABELS: Record<SetupCheck['state'], string> = { ok: 'Ready', missing: 'Missing', optional: 'To do' };
const COLORS: Record<SetupCheck['state'], string> = {
  ok: 'bg-green-100 text-green-900',
  missing: 'bg-red-100 text-red-900',
  optional: 'bg-amber-100 text-amber-900',
};

/** What the site is connected to, for the developer who sets it up: in English only. */
export default async function SetupPage() {
  if (!showSetup()) {
    notFound();
  }
  const checks = await checkSetup();
  return (
    <div lang="en" className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Setup</h1>
        <p className="mt-2 text-muted">What this site is connected to. Set the missing values in .env.local, then restart the server.</p>
      </header>
      <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
        {checks.map((check) => (
          <li key={check.title} className="flex items-start gap-4 p-4">
            <span className={`mt-0.5 w-20 shrink-0 rounded-full px-2 py-1 text-center text-xs font-medium ${COLORS[check.state]}`}>{LABELS[check.state]}</span>
            <div>
              <h2 className="font-semibold">{check.title}</h2>
              <p className="mt-1 text-sm text-muted">{check.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
