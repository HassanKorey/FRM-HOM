'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { BuyerProfile, FarmerProfile, User } from '@/types/api';
import { authApi } from '@/lib/api/auth';
import { isApiError } from '@/lib/api/errors';
import { queryKeys } from '@/lib/query';

/**
 * The signed-in user, or null when signed out (401).
 * Other errors (network, 5xx) are exposed through `error`.
 */
export function useMe() {
  return useQuery<User | null>({
    queryKey: queryKeys.me,
    queryFn: async ({ signal }) => {
      try {
        return await authApi.me(signal);
      } catch (e) {
        if (isApiError(e) && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 60_000,
  });
}

export function useSetMe() {
  const qc = useQueryClient();
  return (user: User | null) => qc.setQueryData(queryKeys.me, user);
}

export function farmerProfileOf(user: User | null | undefined): FarmerProfile | null {
  return user?.role === 'farmer' ? ((user.profile as FarmerProfile | null) ?? null) : null;
}

export function buyerProfileOf(user: User | null | undefined): BuyerProfile | null {
  return user?.role === 'buyer' ? ((user.profile as BuyerProfile | null) ?? null) : null;
}

/** Where a signed-in user should land after login. */
export function homeFor(user: User): string {
  if (user.role === 'farmer') return '/farmer/dashboard';
  if (user.role === 'buyer') return '/buyer/dashboard';
  return '/';
}

/** Only allow same-site relative redirects (prevents open redirects via ?next=). */
export function safeNext(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null;
  return next;
}
