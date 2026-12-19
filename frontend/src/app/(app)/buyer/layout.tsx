'use client';

import { Suspense, type ReactNode } from 'react';
import { RequireAuth } from '@/components/layout/require-auth';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { PageLoader } from '@/components/ui/spinner';

export default function BuyerLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<PageLoader />}>
      <RequireAuth role="buyer">{(user) => <DashboardShell user={user}>{children}</DashboardShell>}</RequireAuth>
    </Suspense>
  );
}
