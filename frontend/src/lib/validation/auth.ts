import { z } from 'zod';
import { emailSchema, phoneSchema, text } from './shared';

const newPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password must be at most 128 characters.');

export const registerSchema = z.object({
  accountType: z.enum(['individual', 'business'], {
    error: 'Choose whether you are signing up as an individual or a business.',
  }),
  fullName: text('Full name', 2, 80),
  email: emailSchema,
  phone: phoneSchema,
  password: newPasswordSchema,
  acceptedTerms: z.boolean().refine((v) => v, 'You must accept the terms to continue.'),
});
export type RegisterFormValues = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.'),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

// The "do the two passwords match" check lives in the form (see ResetPasswordForm),
// not in a schema refine: react-hook-form did not clear a cross-field refine
// error when the user corrected the confirmation, which blocked the submit.
export const resetPasswordSchema = z.object({
  newPassword: newPasswordSchema,
  confirmPassword: z.string().min(1, 'Type your new password again.'),
});
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
export const PASSWORDS_DO_NOT_MATCH = 'The passwords do not match.';
export const passwordsMatch = (v: ResetPasswordFormValues) => v.newPassword === v.confirmPassword;
