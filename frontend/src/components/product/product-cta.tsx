'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { CheckCircle2, MessageSquare } from 'lucide-react';
import type { BuyerProfile, Product } from '@/types/api';
import { useMe } from '@/lib/hooks/use-me';
import { Button, ButtonLink } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/misc';

// Loaded only when a verified buyer opens it (keeps the product page light).
const InquiryModal = dynamic(() => import('@/components/inquiry/inquiry-modal').then((m) => m.InquiryModal), {
  ssr: false,
});

/** Call to action on /products/[id]; depends on who is looking. */
export function ProductCta({ product }: { product: Product }) {
  const { data: me, isPending } = useMe();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const here = `/products/${product.id}`;

  if (isPending) return <Skeleton className="h-12 w-full" />;

  if (!me) {
    return (
      <div className="flex flex-col gap-2">
        <ButtonLink href={`/login?next=${encodeURIComponent(here)}`} size="lg" fullWidth>
          Sign in as a buyer to send an inquiry
        </ButtonLink>
        <p className="text-center text-sm text-muted">
          New to FarmToHome?{' '}
          <Link href="/register/buyer" className="link">
            Create a buyer account
          </Link>
        </p>
      </div>
    );
  }

  if (me.role !== 'buyer') {
    return (
      <div className="flex flex-col gap-2">
        <Button size="lg" fullWidth disabled>
          Inquiries are for buyers
        </Button>
        <p className="text-center text-sm text-muted">You are signed in with a farmer account.</p>
      </div>
    );
  }

  if (me.verificationStatus !== 'verified') {
    return (
      <div className="flex flex-col gap-2">
        <ButtonLink href="/verification" size="lg" fullWidth>
          Complete verification to send inquiries
        </ButtonLink>
        <p className="text-center text-sm text-muted">
          {me.verificationStatus === 'pending'
            ? 'Your account is under review. You can send inquiries once you are verified.'
            : 'Only verified buyers can contact farmers.'}
        </p>
      </div>
    );
  }

  if (sent) {
    return (
      <Alert
        tone="success"
        title="Inquiry sent"
        action={
          <ButtonLink href="/buyer/inquiries" variant="secondary" size="sm">
            View my inquiries
          </ButtonLink>
        }
      >
        The farmer will review it. If they accept, you will both see each other&apos;s contact details.
      </Alert>
    );
  }

  const profile = me.profile as BuyerProfile | null;
  return (
    <>
      <Button size="lg" fullWidth onClick={() => setOpen(true)} icon={<MessageSquare className="size-5" aria-hidden />}>
        Send inquiry
      </Button>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-sm text-muted">
        <CheckCircle2 className="size-4 text-leaf-600" aria-hidden /> You are a verified buyer
      </p>
      {open ? (
        <InquiryModal
          product={product}
          open={open}
          onClose={() => setOpen(false)}
          onSent={() => {
            setOpen(false);
            setSent(true);
          }}
          defaultLocation={profile ? `${profile.town}, ${profile.state}` : undefined}
        />
      ) : null}
    </>
  );
}
