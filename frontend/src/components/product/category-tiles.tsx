import Link from 'next/link';
import { Apple, Carrot, Sprout, Wheat, type LucideIcon } from 'lucide-react';
import type { ProductCategory } from '@/types/api';
import { CATEGORIES, CATEGORY_LABELS } from '@/lib/constants';

/**
 * Plant categories get a simple plant icon. Poultry, livestock and seafood are
 * deliberately text-only tiles (no animal drawings).
 */
const ICONS: Partial<Record<ProductCategory, LucideIcon>> = {
  vegetables: Carrot,
  fruits: Apple,
  grains: Wheat,
  tubers: Sprout,
};

export function CategoryTiles() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
      {CATEGORIES.map((c) => {
        const Icon = ICONS[c];
        return (
          <li key={c}>
            <Link
              href={`/products?category=${c}`}
              className="card flex h-full min-h-24 flex-col items-center justify-center gap-2 p-4 text-center font-semibold text-leaf-900 no-underline transition-colors hover:border-leaf-600 hover:bg-leaf-50"
            >
              {Icon ? (
                <span className="flex size-10 items-center justify-center rounded-full bg-leaf-100 text-leaf-700">
                  <Icon className="size-5" aria-hidden />
                </span>
              ) : null}
              <span>{CATEGORY_LABELS[c]}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
