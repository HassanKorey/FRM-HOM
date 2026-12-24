'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { inquiriesApi } from '@/lib/api/inquiries';
import { queryKeys } from '@/lib/query';
import { useCurrentUser } from '@/lib/hooks/use-current-user';
import { useVerification } from '@/components/verification/wizard';
import { StatusBanner } from '@/components/verification/status-banner';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState, PageHeader, Skeleton } from '@/components/ui/misc';
import { InquiryCard } from '@/components/inquiry/inquiry-card';

export default function BuyerDashboardPage() {
  const user = useCurrentUser();
  const { data: v } = useVerification();
  const recent = useQuery({
    queryKey: queryKeys.myInquiries({ pageSize: 5 }),
    queryFn: () => inquiriesApi.mine({ pageSize: 5 }),
  });

  return (
    <>
      <PageHeader
        title={`Hello, ${user.fullName.split(' ')[0]}`}
        description="Find produce from verified farms and keep track of your inquiries."
        actions={
          <ButtonLink href="/products" icon={<Search className="size-4" aria-hidden />}>
            Browse produce
          </ButtonLink>
        }
      />
      <StatusBanner user={user} note={v?.note} submittedAt={v?.submittedAt} />

      <section aria-labelledby="recent-inquiries">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-inquiries" className="text-h3">
            Recent inquiries
          </h2>
          <Link href="/buyer/inquiries" className="link text-sm">
            View all
          </Link>
        </div>
        {recent.isPending ? (
          <Skeleton className="h-36" />
        ) : recent.data && recent.data.items.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {recent.data.items.map((q) => (
              <li key={q.id}>
                <InquiryCard inquiry={q} viewer="buyer" compact />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No inquiries yet"
            action={<ButtonLink href="/products">Browse produce</ButtonLink>}
          >
            {user.verificationStatus === 'verified'
              ? 'Find a listing and send an inquiry to a verified farmer.'
              : 'Once you are verified, you can send inquiries to farmers.'}
          </EmptyState>
        )}
      </section>
    </>
  );
}
