import Image from 'next/image';
import { cn } from '@/lib/cn';

const SIZES = { sm: 'size-8 text-xs', md: 'size-11 text-sm', lg: 'size-20 text-xl' } as const;
const PX = { sm: 32, md: 44, lg: 80 } as const;

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')).toUpperCase() || '?';
}

/** Profile picture, or the person's initials when they have none. */
export function Avatar({
  name,
  url,
  size = 'md',
  className,
}: {
  name: string;
  url: string | null | undefined;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const base = cn('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full', SIZES[size], className);
  if (url) {
    return (
      <span className={base}>
        <Image src={url} alt="" width={PX[size]} height={PX[size]} className="size-full object-cover" />
      </span>
    );
  }
  return (
    <span className={cn(base, 'bg-leaf-100 font-semibold text-leaf-700')} aria-hidden>
      {initials(name)}
    </span>
  );
}
