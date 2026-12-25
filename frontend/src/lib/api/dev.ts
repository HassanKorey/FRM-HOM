import type { Role, User, VerificationStatus } from '@/types/api';
import { request } from './client';

/** Dev-only mock routes (/dev/*). Not part of the real backend. */
export interface DevUser {
  id: string;
  role: Role;
  fullName: string;
  email: string;
  verificationStatus: VerificationStatus;
  submittedAt: string | null;
}

const DEV_PREFIX = '/api/dev';

export const devApi = {
  users: () => request<{ items: DevUser[] }>('/users', { prefix: DEV_PREFIX }).then((r) => r.items),
  setVerification: (id: string, status: VerificationStatus, note?: string) =>
    request<{ user: User }>(`/users/${encodeURIComponent(id)}/verification`, {
      method: 'POST',
      body: { status, note },
      prefix: DEV_PREFIX,
    }).then((r) => r.user),
  /** The latest password reset link for a user (the mock sends no email). 404 when none. */
  passwordResetLink: (id: string) =>
    request<{ url: string; expiresAt: string }>(`/users/${encodeURIComponent(id)}/password-reset`, {
      prefix: DEV_PREFIX,
    }),
};
