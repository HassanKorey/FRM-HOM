import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { LoginForm, RedirectIfAuthed } from '@/components/auth/auth-forms';
import { PageLoader } from '@/components/ui/spinner';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default function LoginPage() {
  return (
    <div className="w-full max-w-md">
      <Suspense fallback={<PageLoader />}>
        <RedirectIfAuthed>
          <div className="card p-6 shadow-brand sm:p-8">
            <h1 className="text-h2">Sign in</h1>
            <p className="mb-6 mt-1 text-muted">Welcome back to FarmToHome.</p>
            <LoginForm />
          </div>
          <p className="mt-6 text-center text-sm text-muted">
            New here?{' '}
            <Link href="/register" className="link">
              Create an account
            </Link>
          </p>
        </RedirectIfAuthed>
      </Suspense>
    </div>
  );
}
