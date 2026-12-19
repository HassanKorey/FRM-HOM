'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { InquiryStatus } from '@/types/api';
import { inquiriesApi } from '@/lib/api/inquiries';
import { errorMessage } from '@/lib/api/errors';
import { queryKeys } from '@/lib/query';
import { EmptyState, PagerButtons, Skeleton, Tabs } from '@/components/ui/misc';
import { Alert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { InquiryCard } from './inquiry-card';

type Filter = 'all' | InquiryStatus;
const TABS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'declined', label: 'Declined' },
  { value: 'closed', label: 'Closed' },
];
const PAGE_SIZE = 10;

export function InquiryList({ viewer }: { viewer: 'farmer' | 'buyer' }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const params = { status: filter === 'all' ? undefined : filter, page, pageSize: PAGE_SIZE };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: queryKeys.myInquiries(params),
    queryFn: () => inquiriesApi.mine(params),
  });

  return (
    <>
      <div className="mb-5">
        <Tabs
          label="Filter inquiries by status"
          tabs={TABS}
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setPage(1);
          }}
        />
      </div>
      {isPending ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : error ? (
        <Alert
          tone="danger"
          role="alert"
          action={
            <Button size="sm" variant="secondary" onClick={() => refetch()}>
              Try again
            </Button>
          }
        >
          {errorMessage(error)}
        </Alert>
      ) : data.items.length === 0 ? (
        <EmptyState
          title={filter === 'all' ? 'No inquiries yet' : 'Nothing here'}
          action={
            viewer === 'buyer' && filter === 'all' ? (
              <ButtonLink href="/products">Browse produce</ButtonLink>
            ) : viewer === 'farmer' && filter === 'all' ? (
              <ButtonLink href="/farmer/listings" variant="secondary">
                Check your listings
              </ButtonLink>
            ) : null
          }
        >
          {filter !== 'all'
            ? 'No inquiries have this status.'
            : viewer === 'buyer'
              ? 'Find a listing from a verified farmer and send an inquiry.'
              : 'When verified buyers send inquiries about your published listings, they appear here.'}
        </EmptyState>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {data.items.map((q) => (
              <li key={q.id}>
                <InquiryCard inquiry={q} viewer={viewer} />
              </li>
            ))}
          </ul>
          <PagerButtons page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
        </>
      )}
    </>
  );
}
