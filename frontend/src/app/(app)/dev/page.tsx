import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { publicEnv } from '@/lib/env';
import { DevTools } from './dev-tools';

export const metadata: Metadata = { title: 'Dev tools', robots: { index: false, follow: false } };

/** Mock-mode helper. Only exists when NEXT_PUBLIC_ENABLE_DEV_TOOLS=true. */
export default function DevPage() {
  if (!publicEnv.devToolsEnabled) notFound();
  return (
    <div className="container-page py-8 sm:py-10">
      <h1 className="text-h1">Dev tools</h1>
      <p className="mt-1 max-w-2xl text-muted">
        Local development only. Change a user&apos;s verification status in the mock API to test
        every state. This page and the <code>/dev</code> API routes do not exist in production.
      </p>
      <DevTools />
    </div>
  );
}
