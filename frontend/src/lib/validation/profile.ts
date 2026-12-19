import { z } from 'zod';
import type { BuyerProfile, BusinessType, FarmerProfile, ProductCategory } from '@/types/api';
import { BUSINESS_TYPES, CATEGORIES } from '@/lib/constants';
import {
  optionalText,
  optionalWholeNumberString,
  stateSchema,
  text,
  toOptionalNumber,
  toOptionalString,
} from './shared';

export const farmerProfileSchema = z.object({
  farmName: text('Farm name', 2, 100),
  state: stateSchema,
  town: text('Town', 2, 60),
  address: text('Address', 5, 200),
  produceCategories: z
    .array(z.string().refine((c) => (CATEGORIES as readonly string[]).includes(c)))
    .min(1, 'Choose at least one produce category.'),
  experienceYears: optionalWholeNumberString('Years of experience', 0, 80),
  about: optionalText('About', 500),
});
export type FarmerProfileFormValues = z.infer<typeof farmerProfileSchema>;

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

export function toFarmerProfile(v: FarmerProfileFormValues): FarmerProfile {
  return {
    farmName: v.farmName.trim(),
    state: v.state,
    town: v.town.trim(),
    address: v.address.trim(),
    produceCategories: v.produceCategories as ProductCategory[],
    experienceYears: toOptionalNumber(v.experienceYears),
    about: toOptionalString(v.about),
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
  };
}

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
