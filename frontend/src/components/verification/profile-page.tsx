'use client';

import { useState } from 'react';
import { useCurrentUser } from '@/lib/hooks/use-current-user';
import { useSetMe } from '@/lib/hooks/use-me';
import { formatPhone } from '@/lib/format';
import { PageHeader } from '@/components/ui/misc';
import { StatusBadge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { ProfileForm } from './profile-forms';
import { ProfileSummary } from './wizard';

/** /farmer/profile and /buyer/profile. Editable only while unverified or rejected. */
export function ProfilePage() {
  const user = useCurrentUser();
  const setMe = useSetMe();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const editable = user.verificationStatus === 'unverified' || user.verificationStatus === 'rejected';
  const isFarmer = user.role === 'farmer';

  return (
    <>
      <PageHeader
        title={isFarmer ? 'Farm profile' : 'Business profile'}
        actions={<StatusBadge status={user.verificationStatus} />}
      />

      <section className="card mb-6 p-5">
        <h2 className="font-semibold">Account</h2>
        <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted">Name</dt>
            <dd>{user.fullName}</dd>
          </div>
          <div>
            <dt className="text-muted">Email</dt>
            <dd className="break-all">{user.email}</dd>
          </div>
          <div>
            <dt className="text-muted">Phone</dt>
            <dd>{formatPhone(user.phone)}</dd>
          </div>
        </dl>
      </section>

      {!editable ? (
        <Alert tone={user.verificationStatus === 'pending' ? 'warning' : 'info'} className="mb-6">
          {user.verificationStatus === 'pending'
            ? 'Your profile is under review and cannot be changed right now.'
            : 'Your profile is verified. To change verified details, please contact FarmToHome support.'}
        </Alert>
      ) : null}

      {editable && (editing || !user.profile) ? (
        <section className="card p-5 sm:p-6">
          <ProfileForm
            user={user}
            onSaved={(u) => {
              setMe(u);
              setEditing(false);
              toast.success('Profile saved.');
            }}
            secondaryAction={
              user.profile ? (
                <Button variant="ghost" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              ) : undefined
            }
          />
        </section>
      ) : (
        <ProfileSummary user={user} onEdit={editable ? () => setEditing(true) : undefined} />
      )}
    </>
  );
}
