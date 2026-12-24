import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ForgotPasswordForm, RedirectIfAuthed } from '@/components/auth/auth-forms';
import { PageLoader } from '@/components/ui/spinner';

export const metadata: Metadata = { title: 'Forgot password', robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <div className="w-full max-w-md">
      <Suspense fallback={<PageLoader />}>
        <RedirectIfAuthed>
          <div className="card p-6 shadow-brand sm:p-8">
            <h1 className="text-h2">Forgot your password?</h1>
            <p className="mb-6 mt-1 text-muted">
              Enter the email you registered with. We will send instructions to reset your password.
            </p>
            <ForgotPasswordForm />
          </div>
          <p className="mt-6 text-center text-sm">
            <Link href="/login" className="link">
              Back to sign in
            </Link>
          </p>
        </RedirectIfAuthed>
      </Suspense>
    </div>
  );
}
