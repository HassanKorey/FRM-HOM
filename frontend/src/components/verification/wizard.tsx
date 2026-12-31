'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Send } from 'lucide-react';
import type { BuyerProfile, FarmerProfile, User, VerificationState } from '@/types/api';
import { verificationApi } from '@/lib/api/verification';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { queryKeys } from '@/lib/query';
import { useSetMe } from '@/lib/hooks/use-me';
import { BUSINESS_TYPE_LABELS, CATEGORY_LABELS } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { Stepper } from '@/components/ui/misc';
import { Alert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { PageLoader } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { ProfileForm } from './profile-forms';
import { DocumentUpload } from './document-upload';

import { WIZARD_STEPS } from './steps';

export function useVerification() {
  return useQuery({ queryKey: queryKeys.verification, queryFn: () => verificationApi.get() });
}

function missingRequired(v: VerificationState) {
  return v.requiredDocuments.filter((d) => d.required && !d.document);
}

/** First incomplete step: 1 = profile, 2 = documents, 3 = review. */
function firstIncompleteStep(user: User, v: VerificationState): 1 | 2 | 3 {
  if (!user.profileComplete) return 1;
  if (missingRequired(v).length) return 2;
  return 3;
}

/** The whole /verification experience, by status. */
export function VerificationFlow({ user }: { user: User }) {
  const { data: v, isPending, error, refetch } = useVerification();

  if (user.role === 'admin') {
    return <Alert>Admin accounts do not need verification.</Alert>;
  }
  if (isPending) return <PageLoader />;
  if (error || !v) {
    return (
      <Alert
        tone="danger"
        role="alert"
        title="We couldn't load your verification status"
        action={
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            Try again
          </Button>
        }
      >
        {errorMessage(error)}
      </Alert>
    );
  }

  if (v.status === 'pending') return <PendingView v={v} user={user} />;
  if (v.status === 'verified') return <VerifiedView user={user} />;
  return <Wizard user={user} v={v} />;
}

function PendingView({ v, user }: { v: VerificationState; user: User }) {
  return (
    <div className="flex flex-col gap-6">
      <Alert tone="warning" title="Under review">
        Thanks for submitting{v.submittedAt ? ` on ${formatDate(v.submittedAt)}` : ''}. We are
        checking your details and documents. Your profile and documents are locked while we review
        them. You can still browse produce.
      </Alert>
      <section className="card p-5">
        <h2 className="text-h3">What you sent</h2>
        <ul className="mt-3 divide-y divide-line">
          {v.requiredDocuments.map((d) => (
            <li key={d.type} className="flex justify-between gap-3 py-2 text-sm">
              <span>{d.label}</span>
              <span className="truncate text-muted">{d.document ? d.document.fileName : 'Not provided'}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/products" variant="secondary">
          Browse produce
        </ButtonLink>
        <ButtonLink href={user.role === 'farmer' ? '/farmer/dashboard' : '/buyer/dashboard'} variant="ghost">
          Go to dashboard
        </ButtonLink>
      </div>
    </div>
  );
}

function VerifiedView({ user }: { user: User }) {
  return (
    <div className="flex flex-col gap-6">
      <Alert tone="success" title="You are verified">
        {user.role === 'farmer'
          ? 'You can now list your produce. Verified buyers will be able to send you inquiries.'
          : 'You can now send inquiries to verified farmers.'}
      </Alert>
      <div className="flex flex-wrap gap-3">
        {user.role === 'farmer' ? (
          <ButtonLink href="/farmer/listings/new">Create a listing</ButtonLink>
        ) : (
          <ButtonLink href="/products">Browse produce</ButtonLink>
        )}
        <ButtonLink href={user.role === 'farmer' ? '/farmer/dashboard' : '/buyer/dashboard'} variant="secondary">
          Go to dashboard
        </ButtonLink>
      </div>
    </div>
  );
}

function Wizard({ user, v }: { user: User; v: VerificationState }) {
  const [step, setStep] = useState<1 | 2 | 3>(() => firstIncompleteStep(user, v));
  const qc = useQueryClient();
  const setMe = useSetMe();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [submitProblems, setSubmitProblems] = useState<string[]>([]);

  const go = (s: 1 | 2 | 3) => {
    setStep(s);
    window.scrollTo({ top: 0 });
  };

  const updateDoc = (type: string, doc: VerificationState['requiredDocuments'][number]['document']) => {
    qc.setQueryData<VerificationState>(queryKeys.verification, (old) =>
      old
        ? {
            ...old,
            requiredDocuments: old.requiredDocuments.map((d) => (d.type === type ? { ...d, document: doc } : d)),
          }
        : old,
    );
  };

  async function submit() {
    setSubmitting(true);
    setSubmitProblems([]);
    try {
      await verificationApi.submit();
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.verification }),
        qc.invalidateQueries({ queryKey: queryKeys.me }),
      ]);
      toast.success('Submitted. Your account is now under review.');
      window.scrollTo({ top: 0 });
    } catch (e) {
      if (isApiError(e) && e.fields) {
        setSubmitProblems(Object.values(e.fields));
      } else {
        setSubmitProblems([errorMessage(e)]);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const missing = missingRequired(v);

  return (
    <div className="flex flex-col gap-6">
      {v.status === 'rejected' ? (
        <Alert tone="danger" title="Action needed" role="status">
          {v.note ? (
            <>
              <span className="font-semibold">Reviewer&apos;s note:</span> {v.note}
            </>
          ) : (
            'Your verification was not approved.'
          )}{' '}
          Update your details or documents, then submit again.
        </Alert>
      ) : null}

      <Stepper steps={WIZARD_STEPS} current={step} />

      {step === 1 ? (
        <section className="card p-5 sm:p-6" aria-labelledby="step-profile">
          <h2 id="step-profile" className="text-h3">
            {profileTitle(user)}
          </h2>
          <p className="mb-5 mt-1 text-sm text-muted">
            {user.accountType === 'individual'
              ? user.role === 'farmer'
                ? 'Tell us where you grow and what you sell.'
                : 'Tell us where to deliver.'
              : `Tell us about your ${user.role === 'farmer' ? 'farm' : 'business'}.`}{' '}
            Fields marked * are required.
          </p>
          <ProfileForm
            user={user}
            submitLabel="Save and continue"
            onSaved={(u) => {
              setMe(u);
              go(2);
            }}
          />
        </section>
      ) : null}

      {step === 2 ? (
        <section className="flex flex-col gap-4" aria-labelledby="step-docs">
          <div>
            <h2 id="step-docs" className="text-h3">
              Upload documents
            </h2>
            <p className="mt-1 text-sm text-muted">
              Documents are private. Only our review team can see them. Clear photos taken with your
              phone are fine.
            </p>
            {v.requiredDocuments.every((d) => !d.required) ? (
              <p className="mt-2 text-sm font-medium text-ink">
                None are required for your account. You can add the optional one below, or continue.
              </p>
            ) : null}
          </div>
          {v.requiredDocuments.map((item) => (
            <DocumentUpload key={item.type} item={item} editable onChange={(d) => updateDoc(item.type, d)} />
          ))}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <Button variant="ghost" icon={<ArrowLeft className="size-4" aria-hidden />} onClick={() => go(1)}>
              Back to profile
            </Button>
            <Button
              onClick={() => go(3)}
              disabled={missing.length > 0}
              icon={<ArrowRight className="size-4" aria-hidden />}
            >
              Continue to review
            </Button>
          </div>
          {missing.length ? (
            <p className="text-sm text-muted sm:text-right">
              Still needed: {missing.map((m) => m.label).join(', ')}.
            </p>
          ) : null}
        </section>
      ) : null}

      {step === 3 ? (
        <section className="flex flex-col gap-4" aria-labelledby="step-review">
          <h2 id="step-review" className="text-h3">
            Review and submit
          </h2>
          <ProfileSummary user={user} onEdit={() => go(1)} />
          <div className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold">Documents</h3>
              <Button variant="ghost" size="sm" onClick={() => go(2)}>
                Edit
              </Button>
            </div>
            <ul className="mt-2 divide-y divide-line">
              {v.requiredDocuments.map((d) => (
                <li key={d.type} className="flex justify-between gap-3 py-2 text-sm">
                  <span>
                    {d.label}
                    {d.required ? '' : ' (optional)'}
                  </span>
                  <span className={d.document ? 'truncate text-ink' : d.required ? 'text-danger' : 'text-muted'}>
                    {d.document ? d.document.fileName : d.required ? 'Missing' : 'Not provided'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {submitProblems.length ? (
            <Alert tone="danger" role="alert" title="Some information is missing">
              <ul className="list-disc pl-5">
                {submitProblems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </Alert>
          ) : null}
          <p className="text-sm text-muted">
            By submitting, you confirm these details are true. Our team will review them and update
            your status.
          </p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <Button variant="ghost" icon={<ArrowLeft className="size-4" aria-hidden />} onClick={() => go(2)}>
              Back to documents
            </Button>
            <Button
              onClick={submit}
              loading={submitting}
              loadingText="Submitting…"
              disabled={!user.profileComplete || missing.length > 0}
              icon={<Send className="size-4" aria-hidden />}
            >
              Submit for review
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-2 py-1.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="break-words text-ink">{value}</dd>
    </div>
  );
}

/** "Farm profile", "Business profile", or "Your profile" for individuals. */
export function profileTitle(user: Pick<User, 'role' | 'accountType'>) {
  if (user.accountType === 'individual') return user.role === 'farmer' ? 'About you and your produce' : 'Your details';
  return user.role === 'farmer' ? 'Farm profile' : 'Business profile';
}

const ninRow = (last4: string | null | undefined) => (last4 ? `Ending ${last4}` : null);

export function ProfileSummary({ user, onEdit }: { user: User; onEdit?: () => void }) {
  const p = user.profile;
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{profileTitle(user)}</h3>
        {onEdit ? (
          <Button variant="ghost" size="sm" onClick={onEdit}>
            Edit
          </Button>
        ) : null}
      </div>
      {!p ? (
        <p className="mt-2 text-sm text-danger">Not completed yet.</p>
      ) : user.role === 'farmer' ? (
        <FarmerRows p={p as FarmerProfile} />
      ) : user.accountType === 'individual' ? (
        <IndividualBuyerRows p={p as BuyerProfile} />
      ) : (
        <BuyerRows p={p as BuyerProfile} />
      )}
    </div>
  );
}

function FarmerRows({ p }: { p: FarmerProfile }) {
  return (
    <dl className="mt-2">
      <Row label="Farm name" value={p.farmName} />
      <Row label="Location" value={`${p.town}, ${p.state}`} />
      <Row label="Address" value={p.address} />
      <Row label="Produce" value={p.produceCategories.map((c) => CATEGORY_LABELS[c]).join(', ')} />
      <Row label="Experience" value={p.experienceYears != null ? `${p.experienceYears} years` : null} />
      <Row label="About" value={p.about} />
      <Row label="NIN" value={ninRow(p.ninLast4)} />
    </dl>
  );
}

function BuyerRows({ p }: { p: BuyerProfile }) {
  return (
    <dl className="mt-2">
      <Row label="Business" value={p.businessName} />
      <Row label="Type" value={p.businessType ? BUSINESS_TYPE_LABELS[p.businessType] : null} />
      <Row label="Contact" value={[p.contactPersonName, p.contactPersonRole].filter(Boolean).join(', ')} />
      <Row label="Location" value={`${p.town}, ${p.state}`} />
      <Row label="Address" value={p.address} />
      <Row label="CAC number" value={p.cacNumber} />
      <Row label="Weekly needs" value={p.weeklyNeedsNote} />
    </dl>
  );
}

function IndividualBuyerRows({ p }: { p: BuyerProfile }) {
  return (
    <dl className="mt-2">
      <Row label="Location" value={`${p.town}, ${p.state}`} />
      <Row label="Delivery address" value={p.address} />
      <Row label="Usually buys" value={p.weeklyNeedsNote} />
      <Row label="NIN" value={ninRow(p.ninLast4)} />
    </dl>
  );
}
