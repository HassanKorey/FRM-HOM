import { z } from 'zod';
import type {
  Product,
  ProductAttributes,
  ProductCategory,
  ProductInput,
  SeafoodForm,
  Unit,
} from '@/types/api';
import {
  ATTRIBUTES_BY_CATEGORY,
  CATEGORIES,
  SEAFOOD_FORMS,
  UNITS_BY_CATEGORY,
} from '@/lib/constants';
import {
  isValidIsoDate,
  optionalWholeNumberString,
  stateSchema,
  text,
  toOptionalNumber,
  toOptionalString,
  wholeNumberString,
} from './shared';

const DECIMAL_RE = /^\d+(\.\d+)?$/;

export const productFormSchema = z
  .object({
    name: text('Name', 3, 80),
    category: z
      .string()
      .refine((c) => (CATEGORIES as readonly string[]).includes(c), 'Choose a category.'),
    description: text('Description', 10, 1000),
    price: wholeNumberString('Price', 1),
    unit: z.string().min(1, 'Choose a unit.'),
    quantityAvailable: wholeNumberString('Quantity available', 1),
    minimumOrder: optionalWholeNumberString('Minimum order', 1),
    location: z.object({ state: stateSchema, town: text('Town', 2, 60) }),
    availableFrom: z
      .string()
      .refine((v) => v === '' || isValidIsoDate(v), 'Enter a valid date.'),
    attributes: z.object({
      breed: z.string().trim().max(60, 'Breed must be at most 60 characters.'),
      ageMonths: optionalWholeNumberString('Age', 0, 600),
      averageWeightKg: z
        .string()
        .trim()
        .refine(
          (v) => v === '' || (DECIMAL_RE.test(v) && Number(v) > 0),
          'Enter a weight in kg greater than 0.',
        ),
      form: z
        .string()
        .refine(
          (v) => v === '' || (SEAFOOD_FORMS as readonly string[]).includes(v),
          'Choose a form.',
        ),
    }),
  })
  .superRefine((v, ctx) => {
    const units = UNITS_BY_CATEGORY[v.category as ProductCategory] as
      | readonly string[]
      | undefined;
    if (units && v.unit && !units.includes(v.unit)) {
      ctx.addIssue({
        code: 'custom',
        path: ['unit'],
        message: 'Choose a unit allowed for this category.',
      });
    }
    if (
      v.minimumOrder !== '' &&
      v.quantityAvailable !== '' &&
      Number(v.minimumOrder) > Number(v.quantityAvailable)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['minimumOrder'],
        message: 'Minimum order cannot be more than the quantity available.',
      });
    }
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const emptyProductForm: ProductFormValues = {
  name: '',
  category: '',
  description: '',
  price: '',
  unit: '',
  quantityAvailable: '',
  minimumOrder: '',
  location: { state: '', town: '' },
  availableFrom: '',
  attributes: { breed: '', ageMonths: '', averageWeightKg: '', form: '' },
};

/** Form values → contract ProductInput. Drops attributes that do not apply to the category. */
export function toProductInput(v: ProductFormValues): ProductInput {
  const category = v.category as ProductCategory;
  const allowed = ATTRIBUTES_BY_CATEGORY[category] ?? [];
  const attributes: ProductAttributes = {};
  const breed = toOptionalString(v.attributes.breed);
  if (allowed.includes('breed') && breed) attributes.breed = breed;
  if (allowed.includes('ageMonths') && v.attributes.ageMonths.trim() !== '')
    attributes.ageMonths = Number(v.attributes.ageMonths);
  if (allowed.includes('averageWeightKg') && v.attributes.averageWeightKg.trim() !== '')
    attributes.averageWeightKg = Number(v.attributes.averageWeightKg);
  if (allowed.includes('form') && v.attributes.form !== '')
    attributes.form = v.attributes.form as SeafoodForm;
  return {
    name: v.name.trim(),
    category,
    description: v.description.trim(),
    price: Number(v.price),
    unit: v.unit as Unit,
    quantityAvailable: Number(v.quantityAvailable),
    minimumOrder: toOptionalNumber(v.minimumOrder),
    location: { state: v.location.state, town: v.location.town.trim() },
    availableFrom: v.availableFrom || null,
    attributes,
  };
}

export function fromProduct(p: Product): ProductFormValues {
  const a = p.attributes ?? {};
  return {
    name: p.name,
    category: p.category,
    description: p.description,
    price: String(p.price),
    unit: p.unit,
    quantityAvailable: String(p.quantityAvailable),
    minimumOrder: p.minimumOrder != null ? String(p.minimumOrder) : '',
    location: { state: p.location.state, town: p.location.town },
    availableFrom: p.availableFrom ?? '',
    attributes: {
      breed: a.breed ?? '',
      ageMonths: a.ageMonths != null ? String(a.ageMonths) : '',
      averageWeightKg: a.averageWeightKg != null ? String(a.averageWeightKg) : '',
      form: a.form ?? '',
    },
  };
}
