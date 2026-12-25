import type { LoginInput, RegisterInput, User, UserResponse } from '@/types/api';
import { api } from './client';

export const authApi = {
  register: (input: RegisterInput) => api.post<UserResponse>('/auth/register', input).then((r) => r.user),
  login: (input: LoginInput) => api.post<UserResponse>('/auth/login', input).then((r) => r.user),
  logout: () => api.post<void>('/auth/logout'),
  me: (signal?: AbortSignal): Promise<User> =>
    api.get<UserResponse>('/auth/me', undefined, signal).then((r) => r.user),
  /** Always 202 when implemented; may be 501 until the backend implements it. */
  forgotPassword: (email: string) => api.post<void>('/auth/forgot-password', { email }),
  /** 204 on success. 422 with `fields.token` when the link is invalid, expired or used (C20). */
  resetPassword: (token: string, newPassword: string) =>
    api.post<void>('/auth/reset-password', { token, newPassword }),
};
