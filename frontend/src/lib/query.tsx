'use client';

import { QueryCache, QueryClient, QueryClientProvider, MutationCache } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { isApiError } from './api/errors';

export const queryKeys = {
  me: ['me'] as const,
  verification: ['verification'] as const,
  myProducts: (params: object = {}) => ['my-products', params] as const,
  myProduct: (id: string) => ['my-product', id] as const,
  myInquiries: (params: object = {}) => ['my-inquiries', params] as const,
  devUsers: ['dev-users'] as const,
};

/** A session that expired mid-use sends the user to /login, keeping where they were. */
function redirectToLoginOn401(error: unknown) {
  if (typeof window === 'undefined') return;
  if (!isApiError(error) || error.status !== 401) return;
  const path = window.location.pathname;
  const protectedArea = /^\/(farmer|buyer|verification)(\/|$)/.test(path);
  if (!protectedArea) return;
  const next = encodeURIComponent(path + window.location.search);
  // A full page load (not router.push) on purpose: this runs outside React and
  // must also drop every cached query belonging to the expired session.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/login?next=${next}`);
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({ onError: redirectToLoginOn401 }),
        mutationCache: new MutationCache({ onError: redirectToLoginOn401 }),
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (count, error) => {
              if (isApiError(error) && error.status > 0 && error.status < 500) return false;
              return count < 2;
            },
          },
          mutations: { retry: false },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
