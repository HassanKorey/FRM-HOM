import type { Profile, ProfileResponse, User, UserResponse } from '@/types/api';
import { api, uploadWithProgress } from './client';

export const profileApi = {
  get: () => api.get<ProfileResponse>('/me/profile').then((r) => r.profile),
  /** Full replace. Returns the updated user. Omit `nin` to keep the stored one. */
  save: (profile: Profile): Promise<User> => api.put<UserResponse>('/me/profile', profile).then((r) => r.user),
  /** Profile picture: JPEG, PNG or WebP. Replaces any existing one. */
  uploadAvatar: (file: File, onProgress?: (fraction: number) => void): Promise<User> => {
    const form = new FormData();
    form.append('file', file);
    return uploadWithProgress<UserResponse>('/me/avatar', form, onProgress).then((r) => r.user);
  },
  removeAvatar: (): Promise<User> => api.delete<UserResponse>('/me/avatar').then((r) => r.user),
};
