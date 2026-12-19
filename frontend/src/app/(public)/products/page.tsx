import type { Metadata } from 'next';
import type { ProductCategory, ProductListQuery } from '@/types/api';
import { CATEGORIES, CATEGORY_LABELS, LIMITS, NIGERIAN_STATES } from '@/lib/constants';
import { fetchPublicProducts } from '@/lib/api/server';
import { Filters, type CatalogFilters } from '@/components/product/filters';
import { ProductGrid } from '@/components/product/product-card';
import { EmptyState, Pagination } from '@/components/ui/misc';
import { Alert } from '@/components/ui/alert';
import { ButtonLink } from '@/components/ui/button';
import { formatCount } from '@/lib/format';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

function parseFilters(sp: Record<string, string | string[] | undefined>) {
  const q = one(sp.q).trim().slice(0, 80);
  const categoryRaw = one(sp.category);
  const stateRaw = one(sp.state);
  const sortRaw = one(sp.sort);
  const category: ProductCategory | '' = (CATEGORIES as readonly string[]).includes(categoryRaw)
    ? (categoryRaw as ProductCategory)
    : '';
  const state = (NIGERIAN_STATES as readonly string[]).includes(stateRaw) ? stateRaw : '';
  const sort = (['newest', 'price_asc', 'price_desc'] as const).find((s) => s === sortRaw) ?? 'newest';
  const page = Math.max(1, Number.parseInt(one(sp.page), 10) || 1);
  return { q, category, state, sort, page };
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  const what = f.category ? CATEGORY_LABELS[f.category] : 'Produce';
  const where = f.state ? ` in ${f.state}` : '';
  return {
    title: `${what}${where} from verified farmers`,
    description: `Browse ${what.toLowerCase()}${where} listed by verified Nigerian farmers. Send an inquiry to a verified farmer.`,
    alternates: { canonical: '/products' },
  };
}

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const f = parseFilters(await searchParams);
  const query: ProductListQuery = {
    q: f.q || undefined,
    category: f.category || undefined,
    state: f.state || undefined,
    sort: f.sort,
    page: f.page,
    pageSize: LIMITS.catalogPageSize,
  };
  const result = await fetchPublicProducts(query);
  const filtersValue: CatalogFilters = { q: f.q, category: f.category, state: f.state, sort: f.sort };
  const filtered = Boolean(f.q || f.category || f.state);

  const hrefFor = (page: number) => {
    const p = new URLSearchParams();
    if (f.q) p.set('q', f.q);
    if (f.category) p.set('category', f.category);
    if (f.state) p.set('state', f.state);
    if (f.sort !== 'newest') p.set('sort', f.sort);
    if (page > 1) p.set('page', String(page));
    const s = p.toString();
    return s ? `/products?${s}` : '/products';
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <h1 className="text-h1">Browse produce</h1>
      <p className="mb-6 mt-1 text-muted">Every listing comes from a verified farmer.</p>
      <Filters value={filtersValue} />

      <div className="mt-6" aria-live="polite">
        {!result.ok ? (
          <Alert tone="danger" title="We couldn't load listings right now" role="alert">
            {result.error.message} Please refresh the page in a moment.
          </Alert>
        ) : result.data.items.length === 0 ? (
          filtered ? (
            <EmptyState
              title="No listings match your search"
              action={
                <ButtonLink href="/products" variant="secondary">
                  Clear filters
                </ButtonLink>
              }
            >
              Try a different word, category or state.
            </EmptyState>
          ) : (
            <EmptyState
              title="No produce listed yet"
              action={
                <>
                  <ButtonLink href="/register/farmer">List your produce</ButtonLink>
                  <ButtonLink href="/register/buyer" variant="secondary">
                    Join as a buyer
                  </ButtonLink>
                </>
              }
            >
              Be among the first verified farmers to list produce on FarmToHome. Buyers: check back
              soon.
            </EmptyState>
          )
        ) : (
          <>
            <p className="mb-4 text-sm text-muted">
              {formatCount(result.data.total)} {result.data.total === 1 ? 'listing' : 'listings'}
              {f.category ? ` in ${CATEGORY_LABELS[f.category]}` : ''}
              {f.state ? ` from ${f.state}` : ''}
              {f.q ? ` matching “${f.q}”` : ''}
            </p>
            <ProductGrid products={result.data.items} priorityCount={2} />
            <Pagination
              page={result.data.page}
              pageSize={result.data.pageSize}
              total={result.data.total}
              hrefFor={hrefFor}
            />
          </>
        )}
      </div>
    </div>
  );
}
