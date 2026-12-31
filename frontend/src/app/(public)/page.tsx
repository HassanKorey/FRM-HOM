import Link from 'next/link';
import { BadgeCheck, FileCheck2, MessageSquare, PhoneCall, Search, ShieldCheck, Upload, UserPlus } from 'lucide-react';
import { fetchPublicProducts } from '@/lib/api/server';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/misc';
import { ProductGrid } from '@/components/product/product-card';
import { CategoryTiles } from '@/components/product/category-tiles';
import { LeafDecoration } from '@/components/layout/leaf-decoration';

export const revalidate = 30;

const FARMER_STEPS = [
  { icon: UserPlus, title: 'Create a farmer account', body: 'Sell on your own or as a farm business. Tell us what you grow or raise.' },
  { icon: FileCheck2, title: 'Get verified', body: 'Add your NIN, your ID and a photo of your produce. We check every farmer.' },
  { icon: Upload, title: 'List your produce', body: 'Add real photos, your price and quantity, then publish.' },
];
const BUYER_STEPS = [
  { icon: UserPlus, title: 'Create a buyer account', body: 'Buy for your home, or for a restaurant, hotel, bakery, shop or caterer.' },
  { icon: ShieldCheck, title: 'Get verified', body: 'Add your NIN, or proof of your business. We check every buyer.' },
  { icon: MessageSquare, title: 'Send an inquiry', body: 'Ask a verified farmer for the quantity and date you need.' },
];

export default async function HomePage() {
  const latest = await fetchPublicProducts({ sort: 'newest', pageSize: 8 });
  const hasListings = latest.ok && latest.data.items.length > 0;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden leaf-pattern">
        <LeafDecoration className="pointer-events-none absolute -right-16 -top-10 hidden w-[26rem] opacity-80 md:block lg:-right-4" />
        <div className="container-page relative py-14 sm:py-20 lg:py-24">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-leaf-100 px-3 py-1 text-sm font-semibold text-leaf-900">
            <BadgeCheck className="size-4 text-leaf-700" aria-hidden />
            A marketplace for Nigerian produce
          </p>
          <h1 className="mt-5 max-w-2xl text-display">
            Verified farmers.
            <br />
            <span className="text-leaf-600">Verified buyers.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            FarmToHome connects farmers with households, restaurants, hotels, bakeries, supermarkets
            and other businesses. Every account is checked, so you know who you are dealing with.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/products" size="lg" icon={<Search className="size-5" aria-hidden />}>
              Browse produce
            </ButtonLink>
            <ButtonLink href="/register/farmer" size="lg" variant="secondary">
              Join as a farmer
            </ButtonLink>
            <ButtonLink href="/register/buyer" size="lg" variant="ghost">
              Join as a buyer
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-12" aria-labelledby="categories-heading">
        <h2 id="categories-heading" className="text-h2">
          What you can find
        </h2>
        <p className="mb-6 mt-1 text-muted">Produce listed directly by the farmers who grow and raise it.</p>
        <CategoryTiles />
      </section>

      {/* Latest listings: only when real listings exist */}
      <section className="container-page py-6" aria-labelledby="latest-heading">
        {hasListings ? (
          <>
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <h2 id="latest-heading" className="text-h2">
                  Latest listings
                </h2>
                <p className="mt-1 text-muted">Fresh from verified farmers.</p>
              </div>
              <Link href="/products" className="link shrink-0 text-sm font-semibold">
                See all
              </Link>
            </div>
            <ProductGrid products={latest.data.items} />
          </>
        ) : (
          <>
            <h2 id="latest-heading" className="sr-only">
              Listings
            </h2>
            <EmptyState
              title="Be among the first verified farmers to list produce"
              action={
                <>
                  <ButtonLink href="/register/farmer">Join as a farmer</ButtonLink>
                  <ButtonLink href="/register/buyer" variant="secondary">
                    Join as a buyer
                  </ButtonLink>
                </>
              }
            >
              FarmToHome is just getting started. Listings appear here as soon as verified farmers
              publish them.
            </EmptyState>
          </>
        )}
      </section>

      {/* How it works */}
      <section className="container-page py-12" aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-h2">
          How it works
        </h2>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Steps title="For farmers" lead="Reach real, verified buyers: households and businesses." steps={FARMER_STEPS} />
          <Steps title="For buyers" lead="Reliable, traceable supply direct from farms." steps={BUYER_STEPS} />
        </div>
        <div className="mt-6 flex items-start gap-3 rounded-brand bg-leaf-50 p-5 text-sm">
          <PhoneCall className="mt-0.5 size-5 shrink-0 text-leaf-700" aria-hidden />
          <p>
            When a farmer accepts an inquiry, both sides see each other&apos;s phone number and agree on
            price, delivery and payment directly. FarmToHome does not take payments or arrange
            delivery.
          </p>
        </div>
      </section>

      {/* Trust */}
      <section className="container-page py-6" aria-labelledby="trust-heading">
        <div className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2 id="trust-heading" className="text-h3">
              What does “verified” mean?
            </h2>
            <p className="mt-1 max-w-xl text-muted">
              Before an account can list produce or send inquiries, our team checks who you are
              (your NIN and ID) and, for businesses, business documents.
            </p>
          </div>
          <ButtonLink href="/verification-info" variant="secondary">
            How verification works
          </ButtonLink>
        </div>
      </section>
    </>
  );
}

function Steps({
  title,
  lead,
  steps,
}: {
  title: string;
  lead: string;
  steps: { icon: typeof UserPlus; title: string; body: string }[];
}) {
  return (
    <div className="card p-6">
      <h3 className="text-h3">{title}</h3>
      <p className="mt-1 text-muted">{lead}</p>
      <ol className="mt-5 flex flex-col gap-4">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-leaf-100 text-leaf-700">
              <s.icon className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-semibold text-ink">
                <span className="sr-only">Step {i + 1}: </span>
                {s.title}
              </p>
              <p className="text-sm text-muted">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
