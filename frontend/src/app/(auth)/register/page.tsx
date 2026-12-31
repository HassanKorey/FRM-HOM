import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { RedirectIfAuthed } from '@/components/auth/auth-forms';
import { RoleCard } from '@/components/auth/role-card';
import { PageLoader } from '@/components/ui/spinner';

export const metadata: Metadata = {
  title: 'Join FarmToHome',
  description: 'Create a verified farmer or buyer account on FarmToHome.',
};

export default function RegisterPage() {
  return (
    <div className="w-full max-w-3xl">
      <Suspense fallback={<PageLoader />}>
        <RedirectIfAuthed>
          <div className="mb-8 text-center">
            <h1 className="text-h1">Join FarmToHome</h1>
            <p className="mx-auto mt-2 max-w-xl text-muted">
              Every account is checked before it can list produce or send inquiries. Choose the
              account that fits you.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <RoleCard
              href="/register/farmer"
              title="I'm a Farmer"
              body="List your produce and receive inquiries from verified buyers."
              points={['Sell on your own or as a farm business', 'Upload real photos of your produce', 'Accept or decline each inquiry']}
              variant="farmer"
            />
            <RoleCard
              href="/register/buyer"
              title="I'm a Buyer"
              body="Find produce direct from verified farms and send inquiries."
              points={['Buy for your home, or for a restaurant, hotel, shop and more', 'No business registration needed to buy for yourself', 'See contact details once a farmer accepts']}
              variant="buyer"
            />
          </div>
          <p className="mt-8 text-center text-sm text-muted">
            Already have an account?{' '}
            <Link href="/login" className="link">
              Sign in
            </Link>
          </p>
        </RedirectIfAuthed>
      </Suspense>
    </div>
  );
}
