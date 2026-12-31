'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Controller, useForm, useWatch, type FieldError, type UseFormRegisterReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { BuyerProfile, FarmerProfile, User } from '@/types/api';
import { profileApi } from '@/lib/api/profile';
import { formErrorFrom } from '@/lib/form-errors';
import {
  BUSINESS_TYPES,
  BUSINESS_TYPE_LABELS,
  CATEGORIES,
  CATEGORY_LABELS,
  NIGERIAN_STATES,
} from '@/lib/constants';
import {
  buyerProfileSchema,
  farmerProfileSchemaFor,
  fromBuyerProfile,
  fromFarmerProfile,
  fromIndividualBuyerProfile,
  individualBuyerProfileSchemaFor,
  ninNeeded,
  toBuyerProfile,
  toFarmerProfile,
  toIndividualBuyerProfile,
  type BuyerProfileFormValues,
  type FarmerProfileFormValues,
  type IndividualBuyerProfileFormValues,
} from '@/lib/validation/profile';
import { CharCount, FormField, Input, Select, Textarea, describedBy } from '@/components/ui/field';
import { MultiSelectChips } from '@/components/ui/chips';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';

const ABOUT_HINT = 'What you grow or raise, and how. Buyers will see this.';
const FIELD_KEYS = [
  'farmName', 'state', 'town', 'address', 'produceCategories', 'experienceYears', 'about',
  'businessName', 'businessType', 'contactPersonName', 'contactPersonRole', 'cacNumber', 'weeklyNeedsNote',
  'nin',
];
const stateOptions = NIGERIAN_STATES.map((s) => ({ value: s, label: s }));
const categoryOptions = CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }));
const businessOptions = BUSINESS_TYPES.map((b) => ({ value: b, label: BUSINESS_TYPE_LABELS[b] }));

interface FormProps {
  user: User;
  onSaved: (user: User) => void;
  submitLabel?: string;
  secondaryAction?: ReactNode;
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Alert tone="danger" role="alert" className="mb-4">
      {message}
    </Alert>
  );
}

/**
 * NIN entry. Write-only: once one is on file we show its last four digits and
 * a blank field keeps it.
 */
function NinField({
  ninLast4,
  error,
  registration,
}: {
  ninLast4: string | null | undefined;
  error: FieldError | undefined;
  registration: UseFormRegisterReturn<'nin'>;
}) {
  const hint = ninLast4
    ? `On file: ending ${ninLast4}. Leave blank to keep it.`
    : '11 digits. Kept private: used only to confirm who you are, never shown to other users.';
  return (
    <FormField
      label="NIN (National Identification Number)"
      htmlFor="nin"
      required={!ninLast4}
      optional={!!ninLast4}
      hint={hint}
      error={error?.message}
    >
      <Input
        id="nin"
        inputMode="numeric"
        autoComplete="off"
        maxLength={14}
        className="max-w-60"
        placeholder={ninLast4 ? `•••• ${ninLast4}` : undefined}
        invalid={!!error}
        {...describedBy('nin', { error: error?.message, hint: true })}
        {...registration}
      />
    </FormField>
  );
}

export function FarmerProfileForm({ user, onSaved, submitLabel = 'Save profile', secondaryAction }: FormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const individual = user.accountType === 'individual';
  const needsNin = ninNeeded(user);
  const schema = useMemo(() => farmerProfileSchemaFor({ individual, ninNeeded: needsNin }), [individual, needsNin]);
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FarmerProfileFormValues>({
    resolver: zodResolver(schema),
    defaultValues: fromFarmerProfile(user.profile as FarmerProfile | null),
    mode: 'onBlur',
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const updated = await profileApi.save(toFarmerProfile(values));
      onSaved(updated);
    } catch (e) {
      setFormError(formErrorFrom(e, setError, FIELD_KEYS));
    }
  });

  const about = useWatch({ control, name: 'about' }) ?? '';

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormError message={formError} />
      <FormField
        label="Farm name"
        htmlFor="farmName"
        required={!individual}
        optional={individual}
        hint={individual ? `Leave blank and buyers will see your name, ${user.fullName}.` : undefined}
        error={errors.farmName?.message}
      >
        <Input
          id="farmName"
          autoComplete="organization"
          invalid={!!errors.farmName}
          {...describedBy('farmName', { error: errors.farmName?.message, hint: individual })}
          {...register('farmName')}
        />
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="State" htmlFor="state" required error={errors.state?.message}>
          <Select
            id="state"
            placeholder="Choose a state"
            options={stateOptions}
            invalid={!!errors.state}
            {...describedBy('state', { error: errors.state?.message })}
            {...register('state')}
          />
        </FormField>
        <FormField label="Town" htmlFor="town" required error={errors.town?.message}>
          <Input
            id="town"
            autoComplete="address-level2"
            invalid={!!errors.town}
            {...describedBy('town', { error: errors.town?.message })}
            {...register('town')}
          />
        </FormField>
      </div>
      <FormField
        label={individual ? 'Address' : 'Farm address'}
        htmlFor="address"
        required
        hint={individual ? 'Where you grow or keep your produce.' : undefined}
        error={errors.address?.message}
      >
        <Input
          id="address"
          autoComplete="street-address"
          invalid={!!errors.address}
          {...describedBy('address', { error: errors.address?.message, hint: individual })}
          {...register('address')}
        />
      </FormField>
      <Controller
        control={control}
        name="produceCategories"
        render={({ field }) => (
          <MultiSelectChips
            id="produceCategories"
            legend="What do you produce?"
            required
            options={categoryOptions}
            value={field.value}
            onChange={field.onChange}
            error={errors.produceCategories?.message}
          />
        )}
      />
      <FormField
        label="Years of farming experience"
        htmlFor="experienceYears"
        optional
        error={errors.experienceYears?.message}
      >
        <Input
          id="experienceYears"
          inputMode="numeric"
          className="max-w-40"
          invalid={!!errors.experienceYears}
          {...describedBy('experienceYears', { error: errors.experienceYears?.message })}
          {...register('experienceYears')}
        />
      </FormField>
      <FormField
        label={individual ? 'About you' : 'About your farm'}
        htmlFor="about"
        optional
        hint={ABOUT_HINT}
        error={errors.about?.message}
      >
        <Textarea
          id="about"
          rows={4}
          invalid={!!errors.about}
          {...describedBy('about', { error: errors.about?.message, hint: ABOUT_HINT })}
          {...register('about')}
        />
        <div className="text-right">
          <CharCount value={about} max={500} />
        </div>
      </FormField>
      <NinField ninLast4={user.profile?.ninLast4} error={errors.nin} registration={register('nin')} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {secondaryAction ?? <span />}
        <Button type="submit" loading={isSubmitting} loadingText="Saving…">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function BuyerProfileForm({ user, onSaved, submitLabel = 'Save profile', secondaryAction }: FormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BuyerProfileFormValues>({
    resolver: zodResolver(buyerProfileSchema),
    defaultValues: fromBuyerProfile(user.profile as BuyerProfile | null, user.fullName),
    mode: 'onBlur',
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const updated = await profileApi.save(toBuyerProfile(values));
      onSaved(updated);
    } catch (e) {
      setFormError(formErrorFrom(e, setError, FIELD_KEYS));
    }
  });

  const weekly = useWatch({ control, name: 'weeklyNeedsNote' }) ?? '';
  const f = (name: keyof BuyerProfileFormValues) => ({
    id: name,
    invalid: !!errors[name],
    ...describedBy(name, { error: errors[name]?.message }),
    ...register(name),
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormError message={formError} />
      <FormField label="Business name" htmlFor="businessName" required error={errors.businessName?.message}>
        <Input autoComplete="organization" {...f('businessName')} />
      </FormField>
      <FormField label="Business type" htmlFor="businessType" required error={errors.businessType?.message}>
        <Select placeholder="Choose a type" options={businessOptions} {...f('businessType')} />
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          label="Contact person"
          htmlFor="contactPersonName"
          required
          hint="Farmers see this name and your phone number after they accept an inquiry."
          error={errors.contactPersonName?.message}
        >
          <Input autoComplete="name" {...f('contactPersonName')} />
        </FormField>
        <FormField
          label="Their role"
          htmlFor="contactPersonRole"
          optional
          error={errors.contactPersonRole?.message}
        >
          <Input placeholder="e.g. Procurement lead" {...f('contactPersonRole')} />
        </FormField>
      </div>
      <FormField label="Business address" htmlFor="address" required error={errors.address?.message}>
        <Input autoComplete="street-address" {...f('address')} />
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="State" htmlFor="state" required error={errors.state?.message}>
          <Select placeholder="Choose a state" options={stateOptions} {...f('state')} />
        </FormField>
        <FormField label="Town" htmlFor="town" required error={errors.town?.message}>
          <Input autoComplete="address-level2" {...f('town')} />
        </FormField>
      </div>
      <FormField
        label="CAC registration number"
        htmlFor="cacNumber"
        optional
        hint="For example RC1234567."
        error={errors.cacNumber?.message}
      >
        <Input className="max-w-60" {...f('cacNumber')} />
      </FormField>
      <FormField
        label="What do you usually need each week?"
        htmlFor="weeklyNeedsNote"
        optional
        hint="Helps farmers understand your needs."
        error={errors.weeklyNeedsNote?.message}
      >
        <Textarea rows={3} {...f('weeklyNeedsNote')} />
        <div className="text-right">
          <CharCount value={weekly} max={500} />
        </div>
      </FormField>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {secondaryAction ?? <span />}
        <Button type="submit" loading={isSubmitting} loadingText="Saving…">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** Buyers shopping for themselves: where to deliver, and a NIN. No business details. */
export function IndividualBuyerProfileForm({
  user,
  onSaved,
  submitLabel = 'Save profile',
  secondaryAction,
}: FormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const needsNin = ninNeeded(user);
  const schema = useMemo(() => individualBuyerProfileSchemaFor({ ninNeeded: needsNin }), [needsNin]);
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<IndividualBuyerProfileFormValues>({
    resolver: zodResolver(schema),
    defaultValues: fromIndividualBuyerProfile(user.profile as BuyerProfile | null),
    mode: 'onBlur',
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      onSaved(await profileApi.save(toIndividualBuyerProfile(values, user.fullName)));
    } catch (e) {
      setFormError(formErrorFrom(e, setError, FIELD_KEYS));
    }
  });

  const weekly = useWatch({ control, name: 'weeklyNeedsNote' }) ?? '';
  const f = (name: Exclude<keyof IndividualBuyerProfileFormValues, 'nin'>) => ({
    id: name,
    invalid: !!errors[name],
    ...describedBy(name, { error: errors[name]?.message }),
    ...register(name),
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormError message={formError} />
      <FormField label="Delivery address" htmlFor="address" required error={errors.address?.message}>
        <Input autoComplete="street-address" {...f('address')} />
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="State" htmlFor="state" required error={errors.state?.message}>
          <Select placeholder="Choose a state" options={stateOptions} {...f('state')} />
        </FormField>
        <FormField label="Town" htmlFor="town" required error={errors.town?.message}>
          <Input autoComplete="address-level2" {...f('town')} />
        </FormField>
      </div>
      <NinField ninLast4={user.profile?.ninLast4} error={errors.nin} registration={register('nin')} />
      <FormField
        label="What do you usually buy?"
        htmlFor="weeklyNeedsNote"
        optional
        hint="Helps farmers understand your needs."
        error={errors.weeklyNeedsNote?.message}
      >
        <Textarea rows={3} {...f('weeklyNeedsNote')} />
        <div className="text-right">
          <CharCount value={weekly} max={500} />
        </div>
      </FormField>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {secondaryAction ?? <span />}
        <Button type="submit" loading={isSubmitting} loadingText="Saving…">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function ProfileForm(props: FormProps) {
  if (props.user.role === 'farmer') return <FarmerProfileForm {...props} />;
  if (props.user.accountType === 'individual') return <IndividualBuyerProfileForm {...props} />;
  return <BuyerProfileForm {...props} />;
}
