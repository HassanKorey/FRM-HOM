import Link from 'next/link';
import { cn } from '@/lib/cn';
import { LeafGlyph } from '@/components/ui/misc';

/** Spoken name. The visible "2" must never be read as "two". */
const SPOKEN_NAME = 'Farm to Home';

/**
 * The "2" in the wordmark: its base line ends in an arrow pointing at "Home".
 * The viewBox is cropped to the outer edges of the stroke (top of the curve to
 * the bottom of the base line), so with `align-baseline` the base line sits on
 * the text baseline and the 2 is exactly `h-*` tall. Only the arrow tip
 * overflows below the baseline, on purpose.
 */
function Two() {
  return (
    <svg
      viewBox="0 1 28 33.5"
      aria-hidden="true"
      focusable="false"
      className="ml-[0.05em] mr-[0.12em] inline-block h-[0.72em] w-[0.6em] overflow-visible align-baseline"
    >
      <path
        d="M3 10 C3 3 21 2 21 11 C21 18 10 22 3 31 H24 M19 25.5 L24.5 31 L19 36.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The Farm2Home wordmark. There is no logo yet: this one component is the only
 * place to change when a logo arrives.
 */
export function Brand({
  className,
  tone = 'dark',
  asLink = true,
}: {
  className?: string;
  tone?: 'dark' | 'light';
  asLink?: boolean;
}) {
  const accent = tone === 'dark' ? 'text-leaf-600' : 'text-leaf-200';
  // `hidden`: in the non-link variant the visible wordmark is hidden from
  // screen readers, which read the sr-only spoken name instead.
  const mark = (hidden: boolean) => (
    <>
      <LeafGlyph className={cn('size-6', accent)} />
      <span
        aria-hidden={hidden || undefined}
        className={cn(
          'font-heading text-xl font-extrabold tracking-tight',
          tone === 'dark' ? 'text-leaf-900' : 'text-white',
        )}
      >
        Farm
        <span className={accent}>
          <Two />
        </span>
        Home
      </span>
    </>
  );
  const cls = cn('inline-flex items-center gap-1.5 no-underline', className);
  return asLink ? (
    <Link href="/" className={cls} aria-label={`${SPOKEN_NAME}, home`}>
      {mark(false)}
    </Link>
  ) : (
    <span className={cls}>
      <span className="sr-only">{SPOKEN_NAME}</span>
      {mark(true)}
    </span>
  );
}
