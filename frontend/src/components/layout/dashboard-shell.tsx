'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { LayoutDashboard, ListChecks, MessageSquare, Plus, ShieldCheck, UserRound } from 'lucide-react';
import type { User } from '@/types/api';
import { cn } from '@/lib/cn';
import { StatusBadge } from '@/components/ui/badge';

const FARMER_NAV = [
  { href: '/farmer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/farmer/listings', label: 'My listings', icon: ListChecks },
  { href: '/farmer/listings/new', label: 'New listing', icon: Plus },
  { href: '/farmer/inquiries', label: 'Inquiries', icon: MessageSquare },
  { href: '/farmer/profile', label: 'Farm profile', icon: UserRound },
  { href: '/verification', label: 'Verification', icon: ShieldCheck },
];

const BUYER_NAV = [
  { href: '/buyer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/buyer/inquiries', label: 'My inquiries', icon: MessageSquare },
  { href: '/buyer/profile', label: 'Business profile', icon: UserRound },
  { href: '/verification', label: 'Verification', icon: ShieldCheck },
];

function isActive(pathname: string, href: string) {
  if (href === '/farmer/listings') {
    return pathname === href || /^\/farmer\/listings\/[^/]+\/edit$/.test(pathname);
  }
  return pathname === href;
}

export function DashboardShell({ user, children }: { user: User; children: ReactNode }) {
  const pathname = usePathname();
  const nav = user.role === 'farmer' ? FARMER_NAV : BUYER_NAV;
  return (
    <div className="container-page py-6 md:grid md:grid-cols-[14rem_1fr] md:gap-8 md:py-10">
      <aside className="mb-6 md:mb-0">
        <div className="mb-3 hidden md:block">
          <p className="truncate font-semibold text-ink">{user.fullName}</p>
          <p className="mb-2 text-sm capitalize text-muted">{user.role} account</p>
          <StatusBadge status={user.verificationStatus} />
        </div>
        <nav aria-label="Dashboard">
          <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 md:mx-0 md:flex-col md:overflow-visible md:px-0">
            {nav.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href} className="shrink-0">
                  <Link
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold no-underline md:rounded-xl',
                      active
                        ? 'bg-leaf-600 text-white'
                        : 'border border-line bg-surface text-leaf-900 hover:border-leaf-600 md:border-transparent md:bg-transparent md:hover:bg-leaf-50',
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
