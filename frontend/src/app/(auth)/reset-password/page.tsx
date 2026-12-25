import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetLinkProblem, ResetPasswordForm } from '@/components/auth/auth-forms';

export const metadata: Metadata = {
  title: 'Choose a new password',
  robots: { index: false },
  // The token is in the URL: never send it to other sites.
  referrer: 'no-referrer',
};

type SearchParams = Promise<{ token?: string | string[] }>;

export default async function ResetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).token;
  const token = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? '';

  return (
    <div className="w-full max-w-md">
      <div className="card p-6 shadow-brand sm:p-8">
        <h1 className="text-h2">Choose a new password</h1>
        <p className="mb-6 mt-1 text-muted">
          {token
            ? 'Pick a password you have not used on FarmToHome before.'
            : 'We need a valid link from your email to reset your password.'}
        </p>
        {token ? <ResetPasswordForm token={token} /> : <ResetLinkProblem reason="missing" />}
      </div>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="link">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
