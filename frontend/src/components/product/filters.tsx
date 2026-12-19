import Link from 'next/link';
import { SlidersHorizontal } from 'lucide-react';
import { CATEGORIES, CATEGORY_LABELS, NIGERIAN_STATES, SORT_OPTIONS } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { controlClasses } from '@/components/ui/field-styles';

export interface CatalogFilters {
  q: string;
  category: string;
  state: string;
  sort: string;
}

/**
 * Catalog filters as a plain GET form: works without JavaScript and keeps
 * client JS small. On phones it collapses inside <details>.
 */
export function Filters({ value }: { value: CatalogFilters }) {
  const active = [value.q, value.category, value.state].filter(Boolean).length;
  return (
    <>
      <details className="card group md:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-semibold text-leaf-900">
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="size-4" aria-hidden />
            Search and filters{active ? ` (${active})` : ''}
          </span>
          <span className="text-sm text-muted group-open:hidden">Show</span>
          <span className="hidden text-sm text-muted group-open:inline">Hide</span>
        </summary>
        <div className="border-t border-line p-4">
          <FilterForm value={value} idPrefix="m" />
        </div>
      </details>
      <div className="card hidden p-4 md:block">
        <FilterForm value={value} idPrefix="d" />
      </div>
    </>
  );
}

function FilterForm({ value, idPrefix }: { value: CatalogFilters; idPrefix: string }) {
  const id = (n: string) => `${idPrefix}-${n}`;
  return (
    <form action="/products" method="get" role="search" className="flex flex-col gap-4 md:grid md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end md:gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id('q')} className="text-sm font-semibold">
          Search
        </label>
        <input
          id={id('q')}
          name="q"
          type="search"
          defaultValue={value.q}
          placeholder="e.g. tomatoes, yam, catfish"
          className={controlClasses()}
          maxLength={80}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id('category')} className="text-sm font-semibold">
          Category
        </label>
        <select id={id('category')} name="category" defaultValue={value.category} className={controlClasses()}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id('state')} className="text-sm font-semibold">
          State
        </label>
        <select id={id('state')} name="state" defaultValue={value.state} className={controlClasses()}>
          <option value="">All states</option>
          {NIGERIAN_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id('sort')} className="text-sm font-semibold">
          Sort
        </label>
        <select id={id('sort')} name="sort" defaultValue={value.sort || 'newest'} className={controlClasses()}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex gap-2">
        <Button type="submit" className="flex-1 md:flex-none">
          Apply
        </Button>
        <Link href="/products" className="inline-flex min-h-11 items-center px-2 text-sm text-leaf-700 underline">
          Clear
        </Link>
      </div>
    </form>
  );
}
