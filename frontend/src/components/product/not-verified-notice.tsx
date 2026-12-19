import type { User } from '@/types/api';
import { EmptyState } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/button';
import { ShieldCheck } from 'lucide-react';

const COPY: Record<User['verificationStatus'], string> = {
  unverified: 'Complete your verification to start listing produce.',
  pending: 'Your account is under review. You can list produce once you are verified.',
  rejected: 'Your verification needs attention. Fix the issue and resubmit to start listing.',
  verified: '',
};

/** Shown instead of farmer tools when the account is not verified yet. */
export function NotVerifiedNotice({ user }: { user: User }) {
  return (
    <EmptyState
      title="Only verified farmers can list produce"
      icon={<ShieldCheck className="size-7" aria-hidden />}
      action={<ButtonLink href="/verification">Go to verification</ButtonLink>}
    >
      {COPY[user.verificationStatus]}
    </EmptyState>
  );
}
