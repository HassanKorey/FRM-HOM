'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Eye, Pause, Pencil, Play, Plus, Send } from 'lucide-react';
import type { Product, ProductStatus } from '@/types/api';
import { productsApi } from '@/lib/api/products';
import { errorMessage } from '@/lib/api/errors';
import { queryKeys } from '@/lib/query';
import { useCurrentUser } from '@/lib/hooks/use-current-user';
import { formatDate, formatNaira, formatQuantity } from '@/lib/format';
import { Button, ButtonLink } from '@/components/ui/button';
import { ProductStatusBadge } from '@/components/ui/badge';
import { EmptyState, LeafGlyph, PageHeader, PagerButtons, Skeleton, Tabs } from '@/components/ui/misc';
import { Alert } from '@/components/ui/alert';
import { ConfirmDialog } from '@/components/ui/confirm';
import { useToast } from '@/components/ui/toast';

type Filter = 'all' | ProductStatus;
const TABS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Published' },
  { value: 'draft', label: 'Drafts' },
  { value: 'paused', label: 'Paused' },
  { value: 'sold_out', label: 'Sold out' },
  { value: 'archived', label: 'Archived' },
];
const PAGE_SIZE = 10;

export default function MyListingsPage() {
  const user = useCurrentUser();
  const verified = user.verificationStatus === 'verified';
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const params = { status: filter === 'all' ? undefined : filter, page, pageSize: PAGE_SIZE };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: queryKeys.myProducts(params),
    queryFn: () => productsApi.mine(params),
  });

  return (
    <>
      <PageHeader
        title="My listings"
        actions={
          verified ? (
            <ButtonLink href="/farmer/listings/new" icon={<Plus className="size-4" aria-hidden />}>
              New listing
            </ButtonLink>
          ) : null
        }
      />
      {!verified ? (
        <Alert tone="warning" className="mb-6" title="Verification needed">
          Only verified farmers can create and publish listings.{' '}
          <Link href="/verification" className="link">
            Check your verification
          </Link>
          .
        </Alert>
      ) : null}
      <div className="mb-5">
        <Tabs
          label="Filter listings by status"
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
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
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
          title={filter === 'all' ? 'You have no listings yet' : 'Nothing here'}
          action={
            verified && filter === 'all' ? (
              <ButtonLink href="/farmer/listings/new">Create your first listing</ButtonLink>
            ) : null
          }
        >
          {filter === 'all'
            ? 'Upload real photos of your produce and publish your first listing.'
            : 'No listings have this status.'}
        </EmptyState>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {data.items.map((p) => (
              <li key={p.id}>
                <ListingRow product={p} />
              </li>
            ))}
          </ul>
          <PagerButtons page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
        </>
      )}
    </>
  );
}

function ListingRow({ product: p }: { product: Product }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [confirmArchive, setConfirmArchive] = useState(false);
  const cover = p.images[0];

  const setStatus = useMutation({
    mutationFn: (status: Exclude<ProductStatus, 'archived'>) => productsApi.setStatus(p.id, status),
    onSuccess: (updated) => {
      void qc.invalidateQueries({ queryKey: ['my-products'] });
      toast.success(
        {
          active: 'Listing published.',
          paused: 'Listing paused. It is hidden from buyers.',
          sold_out: 'Marked as sold out.',
          draft: 'Moved to drafts.',
          archived: 'Archived.',
        }[updated.status],
      );
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const archive = useMutation({
    mutationFn: () => productsApi.archive(p.id),
    onSuccess: () => {
      setConfirmArchive(false);
      void qc.invalidateQueries({ queryKey: ['my-products'] });
      toast.success('Listing archived.');
    },
    onError: (e) => {
      setConfirmArchive(false);
      toast.error(errorMessage(e));
    },
  });
  const busy = setStatus.isPending || archive.isPending;
  const archived = p.status === 'archived';

  return (
    <article className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
      <div className="flex min-w-0 flex-1 gap-3">
        <div className="relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-xl bg-leaf-50 sm:w-28">
          {cover ? (
            <Image src={cover.url} alt={p.name} fill sizes="112px" className="object-cover" />
          ) : (
            <span className="flex size-full flex-col items-center justify-center text-xs text-muted">
              <LeafGlyph className="mb-1 size-5 text-leaf-500" />
              No photo
            </span>
          )}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-base font-semibold text-ink">{p.name}</h2>
            <ProductStatusBadge status={p.status} />
          </div>
          <p className="text-sm text-ink">
            {formatNaira(p.price)} per {p.unit} · {formatQuantity(p.quantityAvailable, p.unit)} available
          </p>
          <p className="text-xs text-muted">
            {p.location.town}, {p.location.state} · Updated {formatDate(p.updatedAt)}
          </p>
        </div>
      </div>
      {!archived ? (
        <div className="flex flex-wrap gap-1.5 sm:justify-end">
          <ButtonLink
            href={`/farmer/listings/${p.id}/edit`}
            variant="secondary"
            size="sm"
            icon={<Pencil className="size-4" aria-hidden />}
          >
            Edit
          </ButtonLink>
          {p.status === 'active' ? (
            <>
              <ButtonLink href={`/products/${p.id}`} variant="ghost" size="sm" icon={<Eye className="size-4" aria-hidden />}>
                View
              </ButtonLink>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => setStatus.mutate('paused')} icon={<Pause className="size-4" aria-hidden />}>
                Pause
              </Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => setStatus.mutate('sold_out')}>
                Sold out
              </Button>
            </>
          ) : p.status === 'paused' || p.status === 'sold_out' ? (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setStatus.mutate('active')} icon={<Play className="size-4" aria-hidden />}>
              {p.status === 'paused' ? 'Resume' : 'Back in stock'}
            </Button>
          ) : p.images.length > 0 ? (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setStatus.mutate('active')} icon={<Send className="size-4" aria-hidden />}>
              Publish
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => setConfirmArchive(true)}
            icon={<Archive className="size-4" aria-hidden />}
          >
            Archive
          </Button>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirmArchive}
        title="Archive this listing?"
        confirmLabel="Archive"
        confirmVariant="danger"
        busy={archive.isPending}
        onConfirm={() => archive.mutate()}
        onClose={() => setConfirmArchive(false)}
      >
        “{p.name}” will be removed from the catalog and from your active listings. You can still find
        it under Archived.
      </ConfirmDialog>
    </article>
  );
}
