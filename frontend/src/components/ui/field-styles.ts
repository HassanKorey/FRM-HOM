import { cn } from '@/lib/cn';

/**
 * Shared form-control styles (plain module so server components can use it too).
 * 44 px min height; 16 px text prevents iOS zoom on focus.
 */
export const controlClasses = (invalid?: boolean) =>
  cn(
    'block w-full rounded-xl border bg-surface px-3.5 py-2.5 text-base text-ink min-h-11',
    'placeholder:text-muted/70 transition-colors',
    'focus:outline-none focus-visible:outline-none focus:ring-3 focus:ring-leaf-200 focus:border-leaf-600',
    'disabled:bg-surface-alt disabled:text-muted read-only:bg-surface-alt',
    invalid ? 'border-danger' : 'border-line hover:border-muted/50',
  );
