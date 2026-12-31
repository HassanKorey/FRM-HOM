'use client';

import { useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import type { User } from '@/types/api';
import { profileApi } from '@/lib/api/profile';
import { errorMessage } from '@/lib/api/errors';
import { IMAGE_MIME_TYPES, LIMITS } from '@/lib/constants';
import { useSetMe } from '@/lib/hooks/use-me';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { Avatar } from './avatar';

const MAX_MB = Math.round(LIMITS.imageMaxBytes / (1024 * 1024));

/** Upload, replace or remove the profile picture. Allowed in any verification status. */
export function AvatarUploader({ user }: { user: User }) {
  const input = useRef<HTMLInputElement>(null);
  const setMe = useSetMe();
  const toast = useToast();
  const [busy, setBusy] = useState<'upload' | 'remove' | null>(null);
  const [progress, setProgress] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);

  async function upload(file: File) {
    setProblem(null);
    if (!(IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
      return setProblem('Choose a JPEG, PNG or WebP photo.');
    }
    if (file.size > LIMITS.imageMaxBytes) return setProblem(`Photos must be ${MAX_MB} MB or smaller.`);
    setBusy('upload');
    setProgress(0);
    try {
      setMe(await profileApi.uploadAvatar(file, setProgress));
      toast.success('Profile picture updated.');
    } catch (e) {
      setProblem(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    setProblem(null);
    setBusy('remove');
    try {
      setMe(await profileApi.removeAvatar());
      toast.success('Profile picture removed.');
    } catch (e) {
      setProblem(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar name={user.fullName} url={user.avatarUrl} size="lg" />
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            icon={<Camera className="size-4" aria-hidden />}
            loading={busy === 'upload'}
            loadingText={`Uploading… ${Math.round(progress * 100)}%`}
            disabled={busy !== null}
            onClick={() => input.current?.click()}
          >
            {user.avatarUrl ? 'Change photo' : 'Add a photo'}
          </Button>
          {user.avatarUrl ? (
            <Button
              size="sm"
              variant="ghost"
              icon={<Trash2 className="size-4" aria-hidden />}
              loading={busy === 'remove'}
              loadingText="Removing…"
              disabled={busy !== null}
              onClick={remove}
            >
              Remove
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted">
          {user.role === 'farmer' ? 'Buyers see this next to your listings.' : 'Shown on your account.'}{' '}
          JPEG, PNG or WebP, up to {MAX_MB} MB.
        </p>
        {problem ? (
          <p className="text-sm font-medium text-danger" role="alert">
            {problem}
          </p>
        ) : null}
      </div>
      <input
        ref={input}
        type="file"
        accept={IMAGE_MIME_TYPES.join(',')}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void upload(file);
        }}
      />
    </div>
  );
}
