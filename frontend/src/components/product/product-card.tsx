import Image from 'next/image';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import type { Product } from '@/types/api';
import { CATEGORY_LABELS } from '@/lib/constants';
import { formatNaira, formatQuantity } from '@/lib/format';
import { VerifiedBadge } from '@/components/ui/badge';
import { LeafGlyph } from '@/components/ui/misc';

export function ProductCard({ product: p, priority = false }: { product: Product; priority?: boolean }) {
  const cover = p.images[0];
  return (
    <article className="card group relative flex h-full flex-col overflow-hidden transition-shadow hover:shadow-brand">
      <div className="relative aspect-[4/3] bg-leaf-50">
        {cover ? (
          <Image
            src={cover.url}
            alt={p.name}
            fill
            sizes="(min-width: 1024px) 280px, (min-width: 640px) 45vw, 100vw"
            className="object-cover"
            priority={priority}
          />
        ) : (
          <span className="flex size-full items-center justify-center text-leaf-500">
            <LeafGlyph className="size-10" />
          </span>
        )}
        <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-leaf-900">
          {CATEGORY_LABELS[p.category]}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-semibold leading-snug text-ink">
          <Link href={`/products/${p.id}`} className="no-underline after:absolute after:inset-0 after:content-['']">
            {p.name}
          </Link>
        </h3>
        <p className="mt-1 font-heading text-lg font-bold text-leaf-900">
          {formatNaira(p.price)} <span className="text-sm font-medium text-muted">per {p.unit}</span>
        </p>
        <p className="text-sm text-muted">{formatQuantity(p.quantityAvailable, p.unit)} available</p>
        <p className="mt-2 flex items-center gap-1 text-sm text-muted">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          {p.location.town}, {p.location.state}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-3 text-sm">
          <span className="truncate font-medium text-ink">{p.farmer.farmName}</span>
          {p.farmer.verified ? <VerifiedBadge /> : null}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, priorityCount = 0 }: { products: Product[]; priorityCount?: number }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
