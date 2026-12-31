import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarDays, MapPin, Package, Sprout } from 'lucide-react';
import type { Product } from '@/types/api';
import { fetchPublicProduct } from '@/lib/api/server';
import { CATEGORY_LABELS, SEAFOOD_FORM_LABELS } from '@/lib/constants';
import { formatDate, formatNaira, formatQuantity } from '@/lib/format';
import { ProductGallery } from '@/components/product/product-gallery';
import { ProductCta } from '@/components/product/product-cta';
import { VerifiedBadge } from '@/components/ui/badge';
import { Avatar } from '@/components/profile/avatar';
import { Alert } from '@/components/ui/alert';

type Params = Promise<{ id: string }>;

export const revalidate = 30;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const r = await fetchPublicProduct(id);
  if (!r.ok) return { title: 'Listing not available', robots: { index: false } };
  if (!r.data) notFound();
  const p = r.data;
  const description = `${formatNaira(p.price)} per ${p.unit} from ${p.farmer.farmName}, a verified farmer in ${p.location.town}, ${p.location.state}.`;
  const cover = p.images[0];
  return {
    title: `${p.name} in ${p.location.state}`,
    description,
    alternates: { canonical: `/products/${p.id}` },
    openGraph: {
      title: p.name,
      description,
      type: 'website',
      images: cover ? [{ url: cover.url, alt: p.name }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { id } = await params;
  const r = await fetchPublicProduct(id);
  if (r.ok && !r.data) notFound();
  if (!r.ok) {
    return (
      <div className="container-page py-10">
        <Alert tone="danger" title="We couldn't load this listing" role="alert">
          {r.error.message} Please refresh the page in a moment.
        </Alert>
      </div>
    );
  }
  const p = r.data as Product;
  const details = productDetails(p);

  return (
    <div className="container-page py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/products" className="link">
              Produce
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href={`/products?category=${p.category}`} className="link">
              {CATEGORY_LABELS[p.category]}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="truncate text-ink">
            {p.name}
          </li>
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <ProductGallery images={p.images} name={p.name} />

        <div className="flex flex-col gap-6">
          <div>
            <h1 className="text-h1">{p.name}</h1>
            <p className="mt-3 font-heading text-3xl font-extrabold text-leaf-900">
              {formatNaira(p.price)} <span className="text-base font-medium text-muted">per {p.unit}</span>
            </p>
            <ul className="mt-4 flex flex-col gap-2 text-sm">
              <li className="flex items-center gap-2">
                <Package className="size-4 text-leaf-700" aria-hidden />
                {formatQuantity(p.quantityAvailable, p.unit)} available
                {p.minimumOrder ? ` · minimum order ${formatQuantity(p.minimumOrder, p.unit)}` : ''}
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="size-4 text-leaf-700" aria-hidden />
                {p.location.town}, {p.location.state}
              </li>
              {p.availableFrom ? (
                <li className="flex items-center gap-2">
                  <CalendarDays className="size-4 text-leaf-700" aria-hidden />
                  Available from {formatDate(p.availableFrom)}
                </li>
              ) : null}
            </ul>
          </div>

          <div className="card p-5">
            <ProductCta product={p} />
          </div>

          <section className="card p-5" aria-labelledby="farmer-heading">
            <h2 id="farmer-heading" className="text-sm font-semibold text-muted">
              Sold by
            </h2>
            <div className="mt-2 flex items-start gap-3">
              {p.farmer.avatarUrl ? (
                <Avatar name={p.farmer.farmName} url={p.farmer.avatarUrl} />
              ) : (
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-leaf-100 text-leaf-700">
                  <Sprout className="size-5" aria-hidden />
                </span>
              )}
              <div>
                <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                  {p.farmer.farmName}
                  {p.farmer.verified ? (
                    <VerifiedBadge label={p.farmer.accountType === 'individual' ? 'Verified seller' : 'Verified farmer'} />
                  ) : null}
                </p>
                <p className="text-sm text-muted">
                  {[p.farmer.town, p.farmer.state].filter(Boolean).join(', ')}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted">
              <Link href="/verification-info" className="link">
                What verification checks
              </Link>
            </p>
          </section>
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <section aria-labelledby="desc-heading">
          <h2 id="desc-heading" className="text-h3">
            Description
          </h2>
          {/* Plain text only: user content is never rendered as HTML. */}
          <p className="mt-2 whitespace-pre-line text-ink">{p.description}</p>
        </section>
        {details.length ? (
          <section aria-labelledby="details-heading">
            <h2 id="details-heading" className="text-h3">
              Details
            </h2>
            <dl className="mt-2 divide-y divide-line">
              {details.map(([k, v]) => (
                <div key={k} className="grid grid-cols-2 gap-3 py-2 text-sm">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function productDetails(p: Product): [string, string][] {
  const a = p.attributes ?? {};
  const rows: [string, string][] = [
    ['Category', CATEGORY_LABELS[p.category]],
    ['Unit', p.unit],
  ];
  if (a.breed) rows.push(['Breed', a.breed]);
  if (a.ageMonths != null) rows.push(['Age', `${a.ageMonths} months`]);
  if (a.averageWeightKg != null) rows.push(['Average weight', `${a.averageWeightKg} kg`]);
  if (a.form) rows.push(['Form', SEAFOOD_FORM_LABELS[a.form]]);
  rows.push(['Listed', formatDate(p.createdAt)]);
  return rows;
}
