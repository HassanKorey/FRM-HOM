import type { UseFormRegisterReturn } from 'react-hook-form';
import { Building2, User } from 'lucide-react';
import { cn } from '@/lib/cn';

const COPY = {
  farmer: {
    individual: { title: 'Just me', body: 'I grow or raise produce myself. No CAC needed.' },
    business: { title: 'A farm business', body: 'A registered farm, cooperative or agribusiness.' },
  },
  buyer: {
    individual: { title: 'For myself', body: 'Buying for my home or family. No business details.' },
    business: { title: 'For a business', body: 'Restaurant, hotel, bakery, shop, caterer and more.' },
  },
} as const;

/** Individual or business, as two large radio cards. First field of sign-up. */
export function AccountTypeChoice({
  role,
  error,
  registration,
}: {
  role: 'farmer' | 'buyer';
  error?: string;
  registration: UseFormRegisterReturn<'accountType'>;
}) {
  const copy = COPY[role];
  return (
    <fieldset aria-describedby={error ? 'accountType-error' : undefined}>
      <legend className="mb-2 text-sm font-semibold text-ink">
        {role === 'farmer' ? 'Who is selling?' : 'Who are you buying for?'}{' '}
        <span className="text-danger" aria-hidden>
          *
        </span>
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['individual', 'business'] as const).map((type) => {
          const Icon = type === 'individual' ? User : Building2;
          return (
            <label
              key={type}
              className={cn(
                'flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-line p-4 transition-colors',
                'hover:border-leaf-600 has-[:checked]:border-leaf-600 has-[:checked]:bg-leaf-50',
                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-leaf-600',
                error && 'border-danger',
              )}
            >
              <input type="radio" value={type} className="sr-only" {...registration} />
              <Icon className="mt-0.5 size-5 shrink-0 text-leaf-700" aria-hidden />
              <span>
                <span className="block font-semibold text-ink">{copy[type].title}</span>
                <span className="block text-sm text-muted">{copy[type].body}</span>
              </span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p id="accountType-error" className="mt-1.5 text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
