import Link from 'next/link';
import type { ReactNode } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Friendly empty state with an optional call to action. Every list needs one. */
export function EmptyState({
  title,
  children,
  action,
  icon,
  className,
}: {
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'card leaf-pattern flex flex-col items-center px-6 py-12 text-center sm:py-16',
        className,
      )}
    >
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-leaf-100 text-leaf-700">
        {icon ?? <LeafGlyph className="size-7" />}
      </div>
      <h2 className="text-h3">{title}</h2>
      {children ? <div className="mt-2 max-w-md text-muted">{children}</div> : null}
      {action ? <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}

/** Simple leaf drawn in SVG; used for decoration and the brand mark. */
export function LeafGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
      <path
        d="M20 4C11 4 5 9 5 16c0 1.4.3 2.7.8 3.8C7 14 10.5 10.5 16 8.5 11.5 11 8.6 14.6 7.2 20.2 8.5 21 10 21.4 11.5 21.4 17.5 21.4 20 15 20 4Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />;
}

/** Step indicator for the registration wizard. */
export function Stepper({
  steps,
  current,
}: {
  steps: readonly string[];
  /** Zero-based index of the current step. */
  current: number;
}) {
  return (
    <nav aria-label="Progress">
      <ol className="flex items-center gap-2">
        {steps.map((label, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={label} className="flex flex-1 items-center gap-2" aria-current={active ? 'step' : undefined}>
              <span
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold',
                  done && 'border-leaf-600 bg-leaf-600 text-white',
                  active && 'border-leaf-600 bg-surface text-leaf-700',
                  !done && !active && 'border-line bg-surface text-muted',
                )}
              >
                {done ? <Check className="size-4" aria-hidden /> : i + 1}
              </span>
              <span
                className={cn(
                  'hidden text-sm sm:inline',
                  active ? 'font-semibold text-ink' : 'text-muted',
                )}
              >
                {label}
                {done ? <span className="sr-only"> (completed)</span> : null}
              </span>
              <span className="sr-only sm:hidden">
                {label}
                {done ? ' (completed)' : active ? ' (current step)' : ''}
              </span>
              {i < steps.length - 1 ? (
                <span className={cn('h-0.5 flex-1 rounded', done ? 'bg-leaf-600' : 'bg-line')} aria-hidden />
              ) : null}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-sm text-muted sm:hidden">
        Step {current + 1} of {steps.length}: <span className="font-semibold text-ink">{steps[current]}</span>
      </p>
    </nav>
  );
}

/** Link-based pagination (works without JS on server-rendered pages). */
export function Pagination({
  page,
  pageSize,
  total,
  hrefFor,
}: {
  page: number;
  pageSize: number;
  total: number;
  hrefFor: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const prev = page > 1 ? page - 1 : null;
  const next = page < pages ? page + 1 : null;
  const linkCls =
    'inline-flex min-h-11 items-center gap-1 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-leaf-900 hover:border-leaf-600';
  const disabledCls = 'inline-flex min-h-11 items-center gap-1 rounded-full px-4 text-sm text-muted/60';
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-3">
      {prev ? (
        <Link href={hrefFor(prev)} className={linkCls} rel="prev">
          <ChevronLeft className="size-4" aria-hidden /> Previous
        </Link>
      ) : (
        <span className={disabledCls} aria-hidden>
          <ChevronLeft className="size-4" /> Previous
        </span>
      )}
      <p className="text-sm text-muted" aria-current="page">
        Page {page} of {pages}
      </p>
      {next ? (
        <Link href={hrefFor(next)} className={linkCls} rel="next">
          Next <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className={disabledCls} aria-hidden>
          Next <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}

/** Button-based pagination for client lists. */
export function PagerButtons({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (p: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const cls =
    'inline-flex min-h-11 items-center gap-1 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-leaf-900 hover:border-leaf-600 disabled:opacity-50 disabled:cursor-not-allowed';
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-3">
      <button type="button" className={cls} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <ChevronLeft className="size-4" aria-hidden /> Previous
      </button>
      <p className="text-sm text-muted">
        Page {page} of {pages}
      </p>
      <button type="button" className={cls} disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next <ChevronRight className="size-4" aria-hidden />
      </button>
    </nav>
  );
}

/** Simple tab bar (filters lists). Uses links or buttons via render props. */
export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="tablist" aria-label={label} className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={cn(
              'min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors',
              active ? 'bg-leaf-600 text-white' : 'bg-surface text-leaf-900 border border-line hover:border-leaf-600',
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-h1">{title}</h1>
        {description ? <p className="mt-1.5 text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
