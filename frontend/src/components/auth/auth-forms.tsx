'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authApi } from '@/lib/api/auth';
import { isApiError } from '@/lib/api/errors';
import { formErrorFrom } from '@/lib/form-errors';
import { homeFor, safeNext, useMe, useSetMe } from '@/lib/hooks/use-me';
import { normalizeNigerianPhone } from '@/lib/format';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  type ForgotPasswordFormValues,
  type LoginFormValues,
  type RegisterFormValues,
} from '@/lib/validation/auth';
import { FormField, Input, PasswordInput, PhoneInput, describedBy } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { PageLoader } from '@/components/ui/spinner';

/** Auth pages redirect away when the user is already signed in. */
export function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  const { data: me, isPending } = useMe();
  const router = useRouter();
  const params = useSearchParams();
  useEffect(() => {
    if (me) router.replace(safeNext(params.get('next')) ?? homeFor(me));
  }, [me, router, params]);
  if (isPending || me) return <PageLoader />;
  return <>{children}</>;
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const setMe = useSetMe();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onBlur',
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const user = await authApi.login({ email: values.email.trim(), password: values.password });
      setMe(user);
      router.replace(safeNext(params.get('next')) ?? homeFor(user));
    } catch (e) {
      setFormError(formErrorFrom(e, setError, ['email', 'password']));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {formError ? (
        <Alert tone="danger" role="alert">
          {formError}
        </Alert>
      ) : null}
      <FormField label="Email" htmlFor="email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          invalid={!!errors.email}
          {...describedBy('email', { error: errors.email?.message })}
          {...register('email')}
        />
      </FormField>
      <FormField label="Password" htmlFor="password" error={errors.password?.message}>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          invalid={!!errors.password}
          {...describedBy('password', { error: errors.password?.message })}
          {...register('password')}
        />
      </FormField>
      <div className="-mt-2 text-right text-sm">
        <Link href="/forgot-password" className="link">
          Forgot password?
        </Link>
      </div>
      <Button type="submit" size="lg" fullWidth loading={isSubmitting} loadingText="Signing in…">
        Sign in
      </Button>
    </form>
  );
}

export function RegisterAccountForm({ role }: { role: 'farmer' | 'buyer' }) {
  const router = useRouter();
  const setMe = useSetMe();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', phone: '', password: '', acceptedTerms: false },
    mode: 'onBlur',
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const user = await authApi.register({
        role,
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
        phone: normalizeNigerianPhone(values.phone) ?? values.phone,
        password: values.password,
        acceptedTerms: true,
      });
      setMe(user);
      router.push('/verification');
    } catch (e) {
      setFormError(
        formErrorFrom(e, setError, ['fullName', 'email', 'phone', 'password', 'acceptedTerms']),
      );
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {formError ? (
        <Alert tone="danger" role="alert">
          {formError}
        </Alert>
      ) : null}
      <FormField label="Full name" htmlFor="fullName" required error={errors.fullName?.message}>
        <Input
          id="fullName"
          autoComplete="name"
          invalid={!!errors.fullName}
          {...describedBy('fullName', { error: errors.fullName?.message })}
          {...register('fullName')}
        />
      </FormField>
      <FormField label="Email" htmlFor="email" required error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          invalid={!!errors.email}
          {...describedBy('email', { error: errors.email?.message })}
          {...register('email')}
        />
      </FormField>
      <FormField
        label="Phone number"
        htmlFor="phone"
        required
        hint={
          role === 'farmer'
            ? 'Shared with a buyer only after you accept their inquiry.'
            : 'Shared with a farmer only after they accept your inquiry.'
        }
        error={errors.phone?.message}
      >
        <PhoneInput
          id="phone"
          invalid={!!errors.phone}
          {...describedBy('phone', { error: errors.phone?.message, hint: true })}
          {...register('phone')}
        />
      </FormField>
      <FormField
        label="Password"
        htmlFor="password"
        required
        hint="At least 8 characters."
        error={errors.password?.message}
      >
        <PasswordInput
          id="password"
          autoComplete="new-password"
          invalid={!!errors.password}
          {...describedBy('password', { error: errors.password?.message, hint: true })}
          {...register('password')}
        />
      </FormField>
      <div className="flex flex-col gap-1.5">
        <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 size-5 shrink-0 accent-leaf-600"
            aria-invalid={errors.acceptedTerms ? true : undefined}
            aria-describedby={errors.acceptedTerms ? 'acceptedTerms-error' : undefined}
            {...register('acceptedTerms')}
          />
          <span>
            I agree to the FarmToHome terms of use, and I confirm the details I provide are true.
          </span>
        </label>
        {errors.acceptedTerms ? (
          <p id="acceptedTerms-error" className="text-sm font-medium text-danger" role="alert">
            {errors.acceptedTerms.message}
          </p>
        ) : null}
      </div>
      <Button type="submit" size="lg" fullWidth loading={isSubmitting} loadingText="Creating account…">
        Create account and continue
      </Button>
      <p className="text-center text-sm text-muted">
        Already have an account?{' '}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, setState] = useState<'idle' | 'sent' | 'unavailable'>('idle');
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.forgotPassword(values.email.trim());
      setState('sent');
    } catch (e) {
      if (isApiError(e) && e.status === 501) setState('unavailable');
      else setFormError(formErrorFrom(e, setError, ['email']));
    }
  });

  if (state === 'sent') {
    return (
      <Alert tone="success" title="Check your email">
        If an account exists for that email, we have sent instructions to reset your password.
      </Alert>
    );
  }
  if (state === 'unavailable') {
    return (
      <Alert tone="info" title="Password reset is not available yet">
        We are still setting this up. Please contact FarmToHome support to regain access to your
        account.
      </Alert>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {formError ? (
        <Alert tone="danger" role="alert">
          {formError}
        </Alert>
      ) : null}
      <FormField label="Email" htmlFor="email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          invalid={!!errors.email}
          {...describedBy('email', { error: errors.email?.message })}
          {...register('email')}
        />
      </FormField>
      <Button type="submit" size="lg" fullWidth loading={isSubmitting} loadingText="Sending…">
        Send reset instructions
      </Button>
    </form>
  );
}
