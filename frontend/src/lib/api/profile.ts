import type { Profile, ProfileResponse, User, UserResponse } from '@/types/api';
import { api } from './client';

export const profileApi = {
  get: () => api.get<ProfileResponse>('/me/profile').then((r) => r.profile),
  /** Full replace. Returns the updated user. */
  save: (profile: Profile): Promise<User> => api.put<UserResponse>('/me/profile', profile).then((r) => r.user),
};
