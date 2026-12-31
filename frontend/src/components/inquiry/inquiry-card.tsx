'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Phone, UserRound, X } from 'lucide-react';
import type { Inquiry, InquiryStatus } from '@/types/api';
import { inquiriesApi } from '@/lib/api/inquiries';
import { errorMessage } from '@/lib/api/errors';
import { BUSINESS_TYPE_LABELS } from '@/lib/constants';
import { formatDate, formatNaira, formatPhone, formatQuantity } from '@/lib/format';
import { InquiryStatusBadge, VerifiedBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm';
import { useToast } from '@/components/ui/toast';
import { LeafGlyph } from '@/components/ui/misc';

type Action = { to: InquiryStatus; label: string; confirm?: string; variant: 'primary' | 'secondary' | 'danger' | 'ghost' };

function actionsFor(inquiry: Inquiry, viewer: 'farmer' | 'buyer'): Action[] {
  if (inquiry.status === 'new' && viewer === 'farmer') {
    return [
      { to: 'accepted', label: 'Accept', variant: 'primary' },
      {
        to: 'declined',
        label: 'Decline',
        variant: 'secondary',
        confirm: 'Decline this inquiry? The buyer will see that it was declined.',
      },
    ];
  }
  if (inquiry.status === 'new' && viewer === 'buyer') {
    return [{ to: 'closed', label: 'Withdraw', variant: 'ghost', confirm: 'Withdraw this inquiry?' }];
  }
  if (inquiry.status === 'accepted') {
    return [
      {
        to: 'closed',
        label: 'Mark as closed',
        variant: 'ghost',
        confirm: 'Close this inquiry? Contact details will no longer be shown here.',
      },
    ];
  }
  return [];
}

export function InquiryCard({
  inquiry,
  viewer,
  compact = false,
}: {
  inquiry: Inquiry;
  viewer: 'farmer' | 'buyer';
  compact?: boolean;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const [confirming, setConfirming] = useState<Action | null>(null);

  const mutation = useMutation({
    mutationFn: (to: InquiryStatus) => inquiriesApi.setStatus(inquiry.id, to),
    onSuccess: (updated) => {
      setConfirming(null);
      void qc.invalidateQueries({ queryKey: ['my-inquiries'] });
      toast.success(
        updated.status === 'accepted'
          ? 'Inquiry accepted. You can now see each other’s contact details.'
          : updated.status === 'declined'
            ? 'Inquiry declined.'
            : 'Inquiry closed.',
      );
    },
    onError: (e) => {
      setConfirming(null);
      toast.error(errorMessage(e));
    },
  });

  const actions = actionsFor(inquiry, viewer);
  const run = (a: Action) => (a.confirm ? setConfirming(a) : mutation.mutate(a.to));
  const p = inquiry.product;

  return (
    <article className="card p-4 sm:p-5">
      <div className="flex gap-3">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-leaf-50 sm:size-20">
          {p.imageUrl ? (
            <Image src={p.imageUrl} alt={p.name} fill sizes="80px" className="object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center text-leaf-600">
              <LeafGlyph className="size-6" />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="truncate text-base font-semibold text-ink">
              <Link href={`/products/${p.id}`} className="hover:underline">
                {p.name}
              </Link>
            </h3>
            <InquiryStatusBadge status={inquiry.status} />
          </div>
          <p className="text-sm text-muted">
            {formatNaira(p.price)} per {p.unit} · Sent {formatDate(inquiry.createdAt)}
          </p>
          <p className="mt-1 text-sm">
            {viewer === 'farmer' ? (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                From <span className="font-semibold">{inquiry.buyer.businessName}</span>
                <span className="text-muted">
                  (
                  {inquiry.buyer.accountType === 'individual' || !inquiry.buyer.businessType
                    ? 'Individual'
                    : (BUSINESS_TYPE_LABELS[inquiry.buyer.businessType] ?? inquiry.buyer.businessType)}
                  , {inquiry.buyer.state})
                </span>
                {inquiry.buyer.verified ? <VerifiedBadge label="Verified buyer" /> : null}
              </span>
            ) : (
              <>
                To <span className="font-semibold">{inquiry.farmer.farmName}</span>
              </>
            )}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted">Quantity</dt>
          <dd className="font-semibold">{formatQuantity(inquiry.quantity, p.unit)}</dd>
        </div>
        <div>
          <dt className="text-muted">Deliver to</dt>
          <dd className="break-words">{inquiry.deliveryLocation}</dd>
        </div>
        <div>
          <dt className="text-muted">Needed by</dt>
          <dd>{formatDate(inquiry.neededBy)}</dd>
        </div>
      </dl>
      {!compact && inquiry.note ? (
        <p className="mt-3 rounded-xl bg-surface-alt p-3 text-sm">
          <span className="sr-only">Note: </span>
          {inquiry.note}
        </p>
      ) : null}

      {inquiry.status === 'accepted' && inquiry.counterpartContact ? (
        <div className="mt-4 rounded-xl border border-leaf-200 bg-leaf-50 p-4">
          <p className="text-sm font-semibold text-leaf-900">
            {viewer === 'farmer' ? 'Buyer contact' : 'Farmer contact'}
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm">
            <UserRound className="size-4 text-leaf-700" aria-hidden /> {inquiry.counterpartContact.name}
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm">
            <Phone className="size-4 text-leaf-700" aria-hidden />
            <a href={`tel:${inquiry.counterpartContact.phone}`} className="link font-semibold">
              {formatPhone(inquiry.counterpartContact.phone)}
            </a>
          </p>
          <p className="mt-2 text-xs text-muted">
            Agree on price, delivery and payment directly. FarmToHome does not handle payments.
          </p>
        </div>
      ) : inquiry.status === 'new' ? (
        <p className="mt-3 text-xs text-muted">
          Contact details are shared with both sides only after the farmer accepts.
        </p>
      ) : null}

      {actions.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {actions.map((a) => (
            <Button
              key={a.to}
              size="sm"
              variant={a.variant}
              onClick={() => run(a)}
              loading={mutation.isPending && mutation.variables === a.to && !a.confirm}
              disabled={mutation.isPending}
              icon={
                a.to === 'accepted' ? (
                  <Check className="size-4" aria-hidden />
                ) : a.to === 'declined' ? (
                  <X className="size-4" aria-hidden />
                ) : undefined
              }
            >
              {a.label}
            </Button>
          ))}
        </div>
      ) : null}

      <ConfirmDialog
        open={confirming !== null}
        title={confirming?.label ?? ''}
        confirmLabel={confirming?.label ?? 'Confirm'}
        confirmVariant={confirming?.to === 'declined' ? 'danger' : 'primary'}
        busy={mutation.isPending}
        onConfirm={() => confirming && mutation.mutate(confirming.to)}
        onClose={() => setConfirming(null)}
      >
        {confirming?.confirm}
      </ConfirmDialog>
    </article>
  );
}
