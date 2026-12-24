import Link from 'next/link';
import { cn } from '@/lib/cn';
import { LeafGlyph } from '@/components/ui/misc';

/**
 * The FarmToHome wordmark. There is no logo yet: this one component is the only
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
  const content = (
    <>
      <LeafGlyph className={cn('size-6', tone === 'dark' ? 'text-leaf-600' : 'text-leaf-200')} />
      <span
        className={cn(
          'font-heading text-xl font-extrabold tracking-tight',
          tone === 'dark' ? 'text-leaf-900' : 'text-white',
        )}
      >
        Farm<span className={tone === 'dark' ? 'text-leaf-600' : 'text-leaf-200'}>To</span>Home
      </span>
    </>
  );
  const cls = cn('inline-flex items-center gap-1.5 no-underline', className);
  return asLink ? (
    <Link href="/" className={cls} aria-label="FarmToHome, home">
      {content}
    </Link>
  ) : (
    <span className={cls}>{content}</span>
  );
}
