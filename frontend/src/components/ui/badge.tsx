import type { ReactNode } from 'react';
import { AlertCircle, BadgeCheck, Clock, Circle } from 'lucide-react';
import type { InquiryStatus, ProductStatus, VerificationStatus } from '@/types/api';
import {
  INQUIRY_STATUS_LABELS,
  PRODUCT_STATUS_LABELS,
  VERIFICATION_LABELS,
} from '@/lib/constants';
import { cn } from '@/lib/cn';

type Tone = 'neutral' | 'green' | 'amber' | 'red' | 'outline';

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-surface-alt text-muted border-line',
  green: 'bg-leaf-600 text-white border-leaf-600',
  amber: 'bg-warning-bg text-warning border-warning/30',
  red: 'bg-danger-bg text-danger border-danger/30',
  outline: 'bg-surface text-leaf-900 border-leaf-200',
};

export function Badge({
  tone = 'neutral',
  icon,
  children,
  className,
}: {
  tone?: Tone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        toneClasses[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

const verificationTone: Record<VerificationStatus, Tone> = {
  unverified: 'neutral',
  pending: 'amber',
  verified: 'green',
  rejected: 'red',
};
const verificationIcon: Record<VerificationStatus, ReactNode> = {
  unverified: <Circle className="size-3.5" aria-hidden />,
  pending: <Clock className="size-3.5" aria-hidden />,
  verified: <BadgeCheck className="size-3.5" aria-hidden />,
  rejected: <AlertCircle className="size-3.5" aria-hidden />,
};

/** Grey "Not verified", amber "Under review", green "Verified", red "Action needed". */
export function StatusBadge({ status }: { status: VerificationStatus }) {
  return (
    <Badge tone={verificationTone[status]} icon={verificationIcon[status]}>
      {VERIFICATION_LABELS[status]}
    </Badge>
  );
}

/** Shown next to farmer names on public pages (all public farmers are verified). */
export function VerifiedBadge({ label = 'Verified', className }: { label?: string; className?: string }) {
  return (
    <Badge tone="green" icon={<BadgeCheck className="size-3.5" aria-hidden />} className={className}>
      {label}
    </Badge>
  );
}

const productTone: Record<ProductStatus, Tone> = {
  draft: 'neutral',
  active: 'green',
  paused: 'amber',
  sold_out: 'outline',
  archived: 'neutral',
};
export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return <Badge tone={productTone[status]}>{PRODUCT_STATUS_LABELS[status]}</Badge>;
}

const inquiryTone: Record<InquiryStatus, Tone> = {
  new: 'amber',
  accepted: 'green',
  declined: 'red',
  closed: 'neutral',
};
export function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  return <Badge tone={inquiryTone[status]}>{INQUIRY_STATUS_LABELS[status]}</Badge>;
}
