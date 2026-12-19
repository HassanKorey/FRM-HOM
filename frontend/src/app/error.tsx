'use client';

import { useEffect } from 'react';
import { EmptyState } from '@/components/ui/misc';
import { Button, ButtonLink } from '@/components/ui/button';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Log only the digest; never log user data.
    if (error.digest) console.error('Page error', error.digest);
  }, [error]);

  return (
    <div className="container-page py-12">
      <EmptyState
        title="Something went wrong"
        action={
          <>
            <Button onClick={reset}>Try again</Button>
            <ButtonLink href="/" variant="secondary">
              Go home
            </ButtonLink>
          </>
        }
      >
        Please try again. If the problem continues, check your connection.
      </EmptyState>
    </div>
  );
}
