import Link from 'next/link';
import { ArrowRight, Check, ShoppingBasket, Sprout } from 'lucide-react';

/** Large card on /register for choosing an account type. */
export function RoleCard({
  href,
  title,
  body,
  points,
  variant,
}: {
  href: string;
  title: string;
  body: string;
  points: string[];
  variant: 'farmer' | 'buyer';
}) {
  const Icon = variant === 'farmer' ? Sprout : ShoppingBasket;
  return (
    <Link
      href={href}
      className="card group flex flex-col p-6 no-underline shadow-brand transition-colors hover:border-leaf-600 sm:p-7"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-leaf-100 text-leaf-700">
        <Icon className="size-6" aria-hidden />
      </span>
      <h2 className="mt-4 text-h3">{title}</h2>
      <p className="mt-1.5 text-muted">{body}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {points.map((p) => (
          <li key={p} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-leaf-600" aria-hidden />
            {p}
          </li>
        ))}
      </ul>
      <span className="mt-6 inline-flex items-center gap-1.5 font-semibold text-leaf-700 group-hover:gap-2.5">
        Get started <ArrowRight className="size-4 transition-all" aria-hidden />
      </span>
    </Link>
  );
}
