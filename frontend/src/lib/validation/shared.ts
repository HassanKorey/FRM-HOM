import { z } from 'zod';
import { NIGERIAN_STATES } from '@/lib/constants';
import { normalizeNigerianPhone } from '@/lib/format';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const WHOLE_NUMBER_RE = /^\d+$/;

/** Required trimmed text with length bounds and friendly messages. */
export const text = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be at most ${max} characters.`);

/** Optional trimmed text; empty string is allowed. */
export const optionalText = (label: string, max: number) =>
  z.string().trim().max(max, `${label} must be at most ${max} characters.`);

export const stateSchema = z
  .string()
  .refine((s) => (NIGERIAN_STATES as readonly string[]).includes(s), 'Choose a state.');

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email address.')
  .regex(EMAIL_RE, 'Enter a valid email address.');

export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'Enter your phone number.')
  .refine(
    (v) => normalizeNigerianPhone(v) !== null,
    'Enter a Nigerian mobile number, e.g. 0803 123 4567.',
  );

/** Whole number typed into a text input, kept as a string. */
export const wholeNumberString = (label: string, min: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .regex(WHOLE_NUMBER_RE, `${label} must be a whole number.`)
    .refine((v) => Number(v) >= min, `${label} must be at least ${min}.`);

export const optionalWholeNumberString = (label: string, min: number, max?: number) =>
  z
    .string()
    .trim()
    .refine((v) => v === '' || WHOLE_NUMBER_RE.test(v), `${label} must be a whole number.`)
    .refine((v) => v === '' || Number(v) >= min, `${label} must be at least ${min}.`)
    .refine(
      (v) => v === '' || max === undefined || Number(v) <= max,
      `${label} must be at most ${max}.`,
    );

export function isValidIsoDate(s: string): boolean {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** "" → null, else number. */
export const toOptionalNumber = (v: string): number | null => (v.trim() === '' ? null : Number(v));

/** "" → null, else trimmed string. */
export const toOptionalString = (v: string | null | undefined): string | null => {
  const t = (v ?? '').trim();
  return t === '' ? null : t;
};
