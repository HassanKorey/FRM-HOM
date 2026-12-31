import type { Metadata } from 'next';
import { Check, Lock } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'How verification works',
  description:
    'What FarmToHome checks before a farmer can list produce or a buyer can send inquiries.',
};

const FARMER = {
  required: [
    'Your NIN (National Identification Number)',
    'A government-issued ID',
    'A photo of your farm or produce',
  ],
  optional: ['Farm businesses: proof of membership of a cooperative or farmers’ association'],
  profile:
    'State, town, address and what you produce. Farm businesses also give a farm name; if you sell on your own you can skip it and buyers see your name.',
};
const BUYER = {
  required: [
    'Buying for yourself: your NIN. No documents needed.',
    'Buying for a business: proof of your business, such as a CAC certificate or a photo of your storefront',
  ],
  optional: ['A government-issued ID'],
  profile:
    'Buying for yourself: just your delivery address, state and town. For a business: business name and type, contact person, address, state and town.',
};

export default function VerificationInfoPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <div className="max-w-2xl">
        <h1 className="text-h1">How verification works</h1>
        <p className="mt-3 text-lg text-muted">
          FarmToHome only works if both sides can trust each other. So every farmer and every buyer
          is checked by our team before they can trade.
        </p>
      </div>

      <ol className="mt-10 grid gap-4 md:grid-cols-4">
        {[
          ['Create an account', 'Choose Farmer or Buyer, then whether you are signing up on your own or as a business.'],
          ['Complete your profile', 'Tell us about yourself, your farm or your business, and add your NIN if asked.'],
          ['Upload documents', 'Clear phone photos or PDFs are fine. Buyers signing up on their own can skip this.'],
          ['We review', 'Your status shows “Under review” until we finish. If we need something else, we tell you why.'],
        ].map(([t, b], i) => (
          <li key={t} className="card p-5">
            <span className="flex size-8 items-center justify-center rounded-full bg-leaf-600 text-sm font-bold text-white">
              {i + 1}
            </span>
            <h2 className="mt-3 text-base font-semibold text-ink">{t}</h2>
            <p className="mt-1 text-sm text-muted">{b}</p>
          </li>
        ))}
      </ol>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <Side title="For farmers" unlock="Once verified, you can list produce." data={FARMER} />
        <Side title="For buyers" unlock="Once verified, you can send inquiries to farmers." data={BUYER} />
      </div>

      <div className="mt-10 flex items-start gap-3 rounded-brand bg-leaf-50 p-5">
        <Lock className="mt-0.5 size-5 shrink-0 text-leaf-700" aria-hidden />
        <div className="text-sm">
          <p className="font-semibold text-leaf-900">Your documents and NIN stay private</p>
          <p className="mt-1 text-ink">
            Verification documents and your NIN are only seen by our review team. They are never
            shown on your public listings or to other users, and after you save your NIN we only
            ever show its last four digits. Phone numbers are shared between a buyer and a farmer
            only after the farmer accepts an inquiry.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <ButtonLink href="/register/farmer">Join as a farmer</ButtonLink>
        <ButtonLink href="/register/buyer" variant="secondary">
          Join as a buyer
        </ButtonLink>
      </div>
    </div>
  );
}

function Side({
  title,
  unlock,
  data,
}: {
  title: string;
  unlock: string;
  data: { required: string[]; optional: string[]; profile: string };
}) {
  return (
    <section className="card p-6">
      <h2 className="text-h3">{title}</h2>
      <p className="mt-1 text-muted">{unlock}</p>
      <h3 className="mt-5 text-sm font-semibold text-ink">Profile</h3>
      <p className="mt-1 text-sm text-muted">{data.profile}</p>
      <h3 className="mt-5 text-sm font-semibold text-ink">What we need</h3>
      <ul className="mt-2 space-y-2 text-sm">
        {data.required.map((d) => (
          <li key={d} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-leaf-600" aria-hidden />
            {d}
          </li>
        ))}
      </ul>
      <h3 className="mt-5 text-sm font-semibold text-ink">Optional</h3>
      <ul className="mt-2 space-y-2 text-sm text-muted">
        {data.optional.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
    </section>
  );
}
