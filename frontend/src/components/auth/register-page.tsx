import Link from 'next/link';
import { Suspense } from 'react';
import { RedirectIfAuthed, RegisterAccountForm } from './auth-forms';
import { Stepper } from '@/components/ui/misc';
import { PageLoader } from '@/components/ui/spinner';
import { WIZARD_STEPS } from '@/components/verification/steps';

/** Step 1 (Account) of the registration wizard. Steps 2–4 continue on /verification. */
export function RegisterRolePage({ role }: { role: 'farmer' | 'buyer' }) {
  return (
    <div className="w-full max-w-xl">
      <Suspense fallback={<PageLoader />}>
        <RedirectIfAuthed>
          <p className="mb-2 text-sm">
            {role === 'farmer' ? 'Here to buy? ' : 'Here to sell? '}
            <Link href={role === 'farmer' ? '/register/buyer' : '/register/farmer'} className="link">
              {role === 'farmer' ? 'Join as a buyer instead' : 'Join as a farmer instead'}
            </Link>
          </p>
          <h1 className="text-h1">{role === 'farmer' ? 'Join as a farmer' : 'Join as a buyer'}</h1>
          <p className="mb-6 mt-1 text-muted">
            Four short steps. You can stop after any step and continue later.
          </p>
          <div className="mb-6">
            <Stepper steps={WIZARD_STEPS} current={0} />
          </div>
          <div className="card p-6 shadow-brand sm:p-8">
            <h2 className="mb-5 text-h3">Your account</h2>
            <RegisterAccountForm role={role} />
          </div>
        </RedirectIfAuthed>
      </Suspense>
    </div>
  );
}
