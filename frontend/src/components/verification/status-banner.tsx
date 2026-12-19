import type { ReactNode } from 'react';
import type { User } from '@/types/api';
import { Alert } from '@/components/ui/alert';
import { ButtonLink } from '@/components/ui/button';
import { formatDate } from '@/lib/format';

/** Dashboard banner explaining the account's verification status and the next step. */
export function StatusBanner({
  user,
  note,
  submittedAt,
}: {
  user: User;
  note?: string | null;
  submittedAt?: string | null;
}) {
  const isFarmer = user.role === 'farmer';
  const unlock = isFarmer ? 'list your produce' : 'send inquiries to farmers';
  let content: ReactNode = null;

  switch (user.verificationStatus) {
    case 'unverified':
      content = (
        <Alert
          tone="info"
          title="Get verified to start"
          action={
            <ButtonLink href="/verification" size="sm">
              {user.profileComplete ? 'Continue verification' : 'Start verification'}
            </ButtonLink>
          }
        >
          Complete your {isFarmer ? 'farm' : 'business'} profile and upload your documents. Once
          we have checked them, you can {unlock}.
        </Alert>
      );
      break;
    case 'pending':
      content = (
        <Alert tone="warning" title="Under review">
          We are checking your details{submittedAt ? ` (submitted ${formatDate(submittedAt)})` : ''}.
          You can browse produce in the meantime. You will be able to {unlock} once you are verified.
        </Alert>
      );
      break;
    case 'rejected':
      content = (
        <Alert
          tone="danger"
          title="Action needed"
          action={
            <ButtonLink href="/verification" size="sm">
              Fix and resubmit
            </ButtonLink>
          }
        >
          {note ? (
            <>
              <span className="font-semibold">Reviewer&apos;s note:</span> {note}
            </>
          ) : (
            'Your verification was not approved. Please review your details and documents.'
          )}
        </Alert>
      );
      break;
    case 'verified':
      content = (
        <Alert tone="success" title="You are verified">
          {isFarmer
            ? 'Your listings can now appear in the public catalog.'
            : 'You can now send inquiries to verified farmers.'}
        </Alert>
      );
      break;
  }
  return <div className="mb-6">{content}</div>;
}
