'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { VerificationStatus } from '@/types/api';
import { devApi, type DevUser } from '@/lib/api/dev';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { queryKeys } from '@/lib/query';
import { formatDate } from '@/lib/format';
import { StatusBadge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { EmptyState, Skeleton } from '@/components/ui/misc';
import { Input } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';

const STATUSES: VerificationStatus[] = ['unverified', 'pending', 'verified', 'rejected'];

export function DevTools() {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: queryKeys.devUsers,
    queryFn: () => devApi.users(),
  });

  if (isPending) return <Skeleton className="mt-6 h-40" />;
  if (error) {
    return (
      <Alert
        tone="danger"
        className="mt-6"
        title="Could not reach the mock API dev routes"
        action={
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            Try again
          </Button>
        }
      >
        {errorMessage(error)} Is the mock API running on API_BASE_URL?
      </Alert>
    );
  }
  if (data.length === 0) {
    return (
      <EmptyState className="mt-6" title="No users yet">
        Register an account, or run <code>npm run mock:seed-users</code>.
      </EmptyState>
    );
  }
  const pendingFirst = [...data].sort((a, b) => Number(b.verificationStatus === 'pending') - Number(a.verificationStatus === 'pending'));
  return (
    <ul className="mt-6 flex flex-col gap-3">
      {pendingFirst.map((u) => (
        <li key={u.id}>
          <DevUserRow user={u} />
        </li>
      ))}
    </ul>
  );
}

function DevUserRow({ user }: { user: DevUser }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [note, setNote] = useState('');
  const m = useMutation({
    mutationFn: (status: VerificationStatus) => devApi.setVerification(user.id, status, status === 'rejected' ? note : undefined),
    onSuccess: (u) => {
      void qc.invalidateQueries();
      toast.success(`${u.fullName} is now ${u.verificationStatus}.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const noteId = `note-${user.id}`;
  return (
    <article className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold">
            {user.fullName} <span className="text-sm font-normal capitalize text-muted">({user.role})</span>
          </p>
          <p className="break-all text-sm text-muted">
            {user.email}
            {user.submittedAt ? ` · submitted ${formatDate(user.submittedAt)}` : ''}
          </p>
        </div>
        <StatusBadge status={user.verificationStatus} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {STATUSES.filter((s) => s !== 'rejected').map((s) => (
          <Button
            key={s}
            size="sm"
            variant={s === 'verified' ? 'primary' : 'secondary'}
            disabled={m.isPending || user.verificationStatus === s}
            onClick={() => m.mutate(s)}
          >
            {s === 'verified' ? 'Approve' : `Set ${s}`}
          </Button>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor={noteId} className="text-sm font-semibold">
            Rejection note (shown to the user)
          </label>
          <Input id={noteId} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. The ID photo was unreadable." />
        </div>
        <Button
          size="sm"
          variant="danger"
          disabled={m.isPending || note.trim().length === 0}
          onClick={() => m.mutate('rejected')}
        >
          Reject with note
        </Button>
      </div>
      <ResetLink userId={user.id} />
    </article>
  );
}

/** The mock sends no email: show the latest reset link after "Forgot password?" is used. */
function ResetLink({ userId }: { userId: string }) {
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: () => devApi.passwordResetLink(userId),
    onSuccess: (l) => {
      setLink(l);
      setMessage(null);
    },
    onError: (e) => {
      setLink(null);
      setMessage(
        isApiError(e) && e.status === 404
          ? 'No reset link yet. Use "Forgot password?" on the sign-in page with this email first.'
          : errorMessage(e),
      );
    },
  });
  return (
    <div className="mt-3 border-t border-line pt-3 text-sm">
      <Button size="sm" variant="ghost" loading={m.isPending} onClick={() => m.mutate()}>
        Show password reset link
      </Button>
      {link ? (
        <p className="mt-2 break-all">
          <a href={link.url} className="link">
            {link.url}
          </a>{' '}
          <span className="text-muted">(expires {formatDate(link.expiresAt)})</span>
        </p>
      ) : null}
      {message ? <p className="mt-2 text-muted">{message}</p> : null}
    </div>
  );
}
