'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import type { ProductStatus } from '@/types/api';
import { productsApi } from '@/lib/api/products';
import { inquiriesApi } from '@/lib/api/inquiries';
import { queryKeys } from '@/lib/query';
import { useCurrentUser } from '@/lib/hooks/use-current-user';
import { useVerification } from '@/components/verification/wizard';
import { StatusBanner } from '@/components/verification/status-banner';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState, PageHeader, Skeleton } from '@/components/ui/misc';
import { InquiryCard } from '@/components/inquiry/inquiry-card';
import { PRODUCT_STATUS_LABELS } from '@/lib/constants';
import { formatCount } from '@/lib/format';

const SUMMARY: Exclude<ProductStatus, 'archived'>[] = ['active', 'draft', 'paused', 'sold_out'];

export default function FarmerDashboardPage() {
  const user = useCurrentUser();
  const verified = user.verificationStatus === 'verified';
  const { data: v } = useVerification();

  // Real counts from the API (one tiny request per status).
  const counts = useQuery({
    queryKey: queryKeys.myProducts({ summary: true }),
    queryFn: async () => {
      const results = await Promise.all(SUMMARY.map((status) => productsApi.mine({ status, pageSize: 1 })));
      return Object.fromEntries(SUMMARY.map((s, i) => [s, results[i]!.total])) as Record<string, number>;
    },
  });

  const newInquiries = useQuery({
    queryKey: queryKeys.myInquiries({ status: 'new', pageSize: 5 }),
    queryFn: () => inquiriesApi.mine({ status: 'new', pageSize: 5 }),
  });

  const totalListings = counts.data ? Object.values(counts.data).reduce((a, b) => a + b, 0) : 0;

  return (
    <>
      <PageHeader
        title={`Hello, ${user.fullName.split(' ')[0]}`}
        description="Your farm at a glance."
        actions={
          verified ? (
            <ButtonLink href="/farmer/listings/new" icon={<Plus className="size-4" aria-hidden />}>
              New listing
            </ButtonLink>
          ) : null
        }
      />
      <StatusBanner user={user} note={v?.note} submittedAt={v?.submittedAt} />

      <section aria-labelledby="listings-summary" className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="listings-summary" className="text-h3">
            Your listings
          </h2>
          <Link href="/farmer/listings" className="link text-sm">
            View all
          </Link>
        </div>
        {counts.isPending ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SUMMARY.map((s) => (
              <Skeleton key={s} className="h-20" />
            ))}
          </div>
        ) : counts.data && totalListings > 0 ? (
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SUMMARY.map((s) => (
              <div key={s} className="card p-4">
                <dt className="text-sm text-muted">{PRODUCT_STATUS_LABELS[s]}</dt>
                <dd className="font-heading text-2xl font-bold text-leaf-900">{formatCount(counts.data[s] ?? 0)}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <EmptyState
            title="No listings yet"
            action={
              verified ? (
                <ButtonLink href="/farmer/listings/new">Create your first listing</ButtonLink>
              ) : (
                <ButtonLink href="/verification" variant="secondary">
                  Check verification
                </ButtonLink>
              )
            }
          >
            {verified
              ? 'Add real photos of your produce, set a price, and publish. Verified buyers can then send you inquiries.'
              : 'Once your account is verified, you can list your produce here.'}
          </EmptyState>
        )}
      </section>

      <section aria-labelledby="new-inquiries">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="new-inquiries" className="text-h3">
            New inquiries
          </h2>
          <Link href="/farmer/inquiries" className="link text-sm">
            View all
          </Link>
        </div>
        {newInquiries.isPending ? (
          <Skeleton className="h-28" />
        ) : newInquiries.data && newInquiries.data.items.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {newInquiries.data.items.map((q) => (
              <li key={q.id}>
                <InquiryCard inquiry={q} viewer="farmer" compact />
              </li>
            ))}
          </ul>
        ) : (
          <p className="card p-5 text-sm text-muted">
            No new inquiries. When a verified buyer sends one, it will appear here.
          </p>
        )}
      </section>
    </>
  );
}
