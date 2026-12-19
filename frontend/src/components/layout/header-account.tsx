'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, Menu, X } from 'lucide-react';
import { authApi } from '@/lib/api/auth';
import { homeFor, useMe } from '@/lib/hooks/use-me';
import { ButtonLink, buttonClasses } from '@/components/ui/button';
import { publicEnv } from '@/lib/env';
import { cn } from '@/lib/cn';

export function useLogout() {
  const qc = useQueryClient();
  const router = useRouter();
  return async () => {
    try {
      await authApi.logout();
    } catch {
      // Even if the call fails, clear local state; the cookie expires server-side.
    }
    qc.clear();
    qc.setQueryData(['me'], null);
    router.push('/');
    router.refresh();
  };
}

export function HeaderAccount({ nav }: { nav: { href: string; label: string }[] }) {
  const { data: me, isPending } = useMe();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const logout = useLogout();
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Close the mobile menu on navigation (adjust state during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const dashboard = me ? homeFor(me) : null;

  return (
    <>
      {/* Desktop */}
      <div className="hidden items-center gap-2 md:flex">
        {isPending ? (
          <span className="h-11 w-40" aria-hidden />
        ) : me ? (
          <>
            {dashboard ? (
              <ButtonLink href={dashboard} variant="secondary" size="sm">
                My dashboard
              </ButtonLink>
            ) : null}
            <button
              type="button"
              onClick={logout}
              className={buttonClasses('ghost', 'sm')}
            >
              <LogOut className="size-4" aria-hidden />
              Sign out
            </button>
          </>
        ) : (
          <>
            <ButtonLink href="/login" variant="ghost" size="sm">
              Sign in
            </ButtonLink>
            <ButtonLink href="/register" size="sm">
              Join FarmToHome
            </ButtonLink>
          </>
        )}
      </div>

      {/* Mobile */}
      <button
        ref={toggleRef}
        type="button"
        className="flex size-11 items-center justify-center rounded-full text-leaf-900 hover:bg-leaf-50 md:hidden"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
      </button>
      <div
        id="mobile-menu"
        hidden={!open}
        className="absolute inset-x-0 top-16 border-b border-line bg-bg shadow-brand md:hidden"
      >
        <nav aria-label="Mobile" className="container-page flex flex-col gap-1 py-4">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                'rounded-xl px-3 py-3 font-semibold text-leaf-900 no-underline hover:bg-leaf-50',
                pathname === n.href && 'bg-leaf-50',
              )}
            >
              {n.label}
            </Link>
          ))}
          <div className="mt-2 flex flex-col gap-2 border-t border-line pt-4">
            {me ? (
              <>
                {dashboard ? (
                  <ButtonLink href={dashboard} variant="secondary" fullWidth>
                    My dashboard
                  </ButtonLink>
                ) : null}
                <button type="button" onClick={logout} className={buttonClasses('ghost', 'md', 'w-full')}>
                  <LogOut className="size-4" aria-hidden />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <ButtonLink href="/register" fullWidth>
                  Join FarmToHome
                </ButtonLink>
                <ButtonLink href="/login" variant="secondary" fullWidth>
                  Sign in
                </ButtonLink>
              </>
            )}
            {publicEnv.devToolsEnabled ? (
              <Link href="/dev" className="link px-3 py-2 text-sm">
                Dev tools
              </Link>
            ) : null}
          </div>
        </nav>
      </div>
    </>
  );
}
