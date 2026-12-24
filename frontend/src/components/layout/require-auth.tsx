'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import type { Role, User } from '@/types/api';
import { homeFor, useMe } from '@/lib/hooks/use-me';
import { PageLoader } from '@/components/ui/spinner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/api/errors';

/**
 * Client-side guard for logged-in areas. Middleware already redirects when the
 * cookie is missing; this handles expired sessions and wrong roles.
 */
export function RequireAuth({
  role,
  children,
}: {
  role?: Exclude<Role, 'admin'>;
  children: (user: User) => ReactNode;
}) {
  const { data: me, isPending, error, refetch } = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();

  const wrongRole = Boolean(me && role && me.role !== role);

  useEffect(() => {
    if (isPending || error) return;
    if (me === null) {
      const qs = search.toString();
      const next = encodeURIComponent(pathname + (qs ? `?${qs}` : ''));
      router.replace(`/login?next=${next}`);
    } else if (me && wrongRole) {
      router.replace(homeFor(me));
    }
  }, [me, isPending, error, wrongRole, router, pathname, search]);

  if (error) {
    return (
      <div className="container-page py-10">
        <Alert
          tone="danger"
          title="We couldn't load your account"
          role="alert"
          action={
            <Button variant="secondary" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          }
        >
          {errorMessage(error)}
        </Alert>
      </div>
    );
  }
  if (isPending || !me || wrongRole) return <PageLoader />;
  return <>{children(me)}</>;
}
