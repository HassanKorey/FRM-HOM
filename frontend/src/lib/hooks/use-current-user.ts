'use client';

import type { User } from '@/types/api';
import { useMe } from './use-me';

/**
 * Inside role layouts (RequireAuth has already resolved the user), get the user.
 * Throws if used outside a guarded area.
 */
export function useCurrentUser(): User {
  const { data } = useMe();
  if (!data) throw new Error('useCurrentUser must be used inside <RequireAuth>');
  return data;
}
