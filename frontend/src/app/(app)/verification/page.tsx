'use client';

import { Suspense } from 'react';
import { RequireAuth } from '@/components/layout/require-auth';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { VerificationFlow } from '@/components/verification/wizard';
import { PageHeader } from '@/components/ui/misc';
import { PageLoader } from '@/components/ui/spinner';

export default function VerificationPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <RequireAuth>
        {(user) => (
          <DashboardShell user={user}>
            <PageHeader
              title="Verification"
              description={
                user.role === 'farmer'
                  ? 'We check every farmer before their produce goes on FarmToHome.'
                  : 'We check every buyer before they can contact farmers.'
              }
            />
            <VerificationFlow user={user} />
          </DashboardShell>
        )}
      </RequireAuth>
    </Suspense>
  );
}
