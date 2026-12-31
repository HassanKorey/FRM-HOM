import { z } from 'zod';
import type { BuyerProfile, BusinessType, FarmerProfile, ProductCategory, User } from '@/types/api';
import { BUSINESS_TYPES, CATEGORIES } from '@/lib/constants';
import {
  optionalText,
  optionalWholeNumberString,
  stateSchema,
  text,
  toOptionalNumber,
  toOptionalString,
} from './shared';

// ---- NIN ---------------------------------------------------------------------------
export const NIN_RE = /^\d{11}$/;
/** People type NINs with spaces ("123 4567 8901"); the API wants 11 digits. */
export const cleanNin = (v: string) => v.replace(/\s+/g, '');

/** Every seller gives a NIN, and so does every individual buyer. */
export const ninRequired = (user: Pick<User, 'role' | 'accountType'>) =>
  user.role === 'farmer' || user.accountType === 'individual';

/** True when the form must collect a NIN: it is required and none is on file yet. */
export const ninNeeded = (user: Pick<User, 'role' | 'accountType' | 'profile'>) =>
  ninRequired(user) && !user.profile?.ninLast4;

/** Blank is allowed when a NIN is already on file (it is kept). */
const ninSchema = (needed: boolean) =>
  z.string().superRefine((raw, ctx) => {
    const v = cleanNin(raw);
    if (!v) {
      if (needed) ctx.addIssue({ code: 'custom', message: 'Enter your NIN.' });
      return;
    }
    if (!NIN_RE.test(v)) ctx.addIssue({ code: 'custom', message: 'NIN must be 11 digits.' });
  });

/** Send `nin` only when the user typed one: omitting it keeps the stored NIN. */
const ninPart = (v: string) => (cleanNin(v) ? { nin: cleanNin(v) } : {});

export interface ProfileSchemaContext {
  individual: boolean;
  /** From ninNeeded(user). */
  ninNeeded: boolean;
}

// ---- Farmer (seller) ---------------------------------------------------------------
const optionalFarmName = z
  .string()
  .trim()
  .max(100, 'Farm name must be at most 100 characters.')
  .refine((v) => v === '' || v.length >= 2, 'Farm name must be at least 2 characters.');

export function farmerProfileSchemaFor({ individual, ninNeeded }: ProfileSchemaContext) {
  return z.object({
    farmName: individual ? optionalFarmName : text('Farm name', 2, 100),
    state: stateSchema,
    town: text('Town', 2, 60),
    address: text('Address', 5, 200),
    produceCategories: z
      .array(z.string().refine((c) => (CATEGORIES as readonly string[]).includes(c)))
      .min(1, 'Choose at least one produce category.'),
    experienceYears: optionalWholeNumberString('Years of experience', 0, 80),
    about: optionalText('About', 500),
    nin: ninSchema(ninNeeded),
  });
}
/** Business seller with a NIN already on file. */
export const farmerProfileSchema = farmerProfileSchemaFor({ individual: false, ninNeeded: false });
export type FarmerProfileFormValues = z.infer<typeof farmerProfileSchema>;

export function toFarmerProfile(v: FarmerProfileFormValues): FarmerProfile {
  return {
    farmName: v.farmName.trim() || null,
    state: v.state,
    town: v.town.trim(),
    address: v.address.trim(),
    produceCategories: v.produceCategories as ProductCategory[],
    experienceYears: toOptionalNumber(v.experienceYears),
    about: toOptionalString(v.about),
    ...ninPart(v.nin),
  };
}

export function fromFarmerProfile(p: FarmerProfile | null | undefined): FarmerProfileFormValues {
  return {
    farmName: p?.farmName ?? '',
    state: p?.state ?? '',
    town: p?.town ?? '',
    address: p?.address ?? '',
    produceCategories: p?.produceCategories ?? [],
    experienceYears: p?.experienceYears != null ? String(p.experienceYears) : '',
    about: p?.about ?? '',
    nin: '',
  };
}

// ---- Business buyer ----------------------------------------------------------------
export const buyerProfileSchema = z.object({
  businessName: text('Business name', 2, 100),
  businessType: z
    .string()
    .refine((b) => (BUSINESS_TYPES as readonly string[]).includes(b), 'Choose a business type.'),
  contactPersonName: text('Contact person name', 2, 80),
  contactPersonRole: optionalText('Contact role', 60),
  address: text('Address', 5, 200),
  state: stateSchema,
  town: text('Town', 2, 60),
  cacNumber: optionalText('CAC number', 20),
  weeklyNeedsNote: optionalText('Weekly needs', 500),
});
export type BuyerProfileFormValues = z.infer<typeof buyerProfileSchema>;

export function toBuyerProfile(v: BuyerProfileFormValues): BuyerProfile {
  return {
    businessName: v.businessName.trim(),
    businessType: v.businessType as BusinessType,
    contactPersonName: v.contactPersonName.trim(),
    contactPersonRole: toOptionalString(v.contactPersonRole),
    address: v.address.trim(),
    state: v.state,
    town: v.town.trim(),
    cacNumber: toOptionalString(v.cacNumber),
    weeklyNeedsNote: toOptionalString(v.weeklyNeedsNote),
  };
}

export function fromBuyerProfile(
  p: BuyerProfile | null | undefined,
  fallbackName = '',
): BuyerProfileFormValues {
  return {
    businessName: p?.businessName ?? '',
    businessType: p?.businessType ?? '',
    contactPersonName: p?.contactPersonName ?? fallbackName,
    contactPersonRole: p?.contactPersonRole ?? '',
    address: p?.address ?? '',
    state: p?.state ?? '',
    town: p?.town ?? '',
    cacNumber: p?.cacNumber ?? '',
    weeklyNeedsNote: p?.weeklyNeedsNote ?? '',
  };
}

// ---- Individual buyer: just where to deliver, plus a NIN ----------------------------
export function individualBuyerProfileSchemaFor({ ninNeeded }: Pick<ProfileSchemaContext, 'ninNeeded'>) {
  return z.object({
    address: text('Address', 5, 200),
    state: stateSchema,
    town: text('Town', 2, 60),
    weeklyNeedsNote: optionalText('Weekly needs', 500),
    nin: ninSchema(ninNeeded),
  });
}
export type IndividualBuyerProfileFormValues = z.infer<ReturnType<typeof individualBuyerProfileSchemaFor>>;

/** The server fills the business fields with null and the contact name with the user's name. */
export function toIndividualBuyerProfile(v: IndividualBuyerProfileFormValues, fullName: string): BuyerProfile {
  return {
    businessName: null,
    businessType: null,
    contactPersonName: fullName,
    contactPersonRole: null,
    address: v.address.trim(),
    state: v.state,
    town: v.town.trim(),
    cacNumber: null,
    weeklyNeedsNote: toOptionalString(v.weeklyNeedsNote),
    ...ninPart(v.nin),
  };
}

export function fromIndividualBuyerProfile(p: BuyerProfile | null | undefined): IndividualBuyerProfileFormValues {
  return {
    address: p?.address ?? '',
    state: p?.state ?? '',
    town: p?.town ?? '',
    weeklyNeedsNote: p?.weeklyNeedsNote ?? '',
    nin: '',
  };
}
