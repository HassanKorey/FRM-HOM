import { z } from 'zod';
import type { InquiryInput } from '@/types/api';
import { todayIso } from '@/lib/format';
import { isValidIsoDate, optionalText, text, toOptionalString, wholeNumberString } from './shared';

export function inquiryFormSchema(minimumOrder: number, today: string = todayIso()) {
  return z.object({
    quantity: wholeNumberString('Quantity', minimumOrder),
    deliveryLocation: text('Delivery location', 3, 200),
    neededBy: z
      .string()
      .min(1, 'Choose the date you need it by.')
      .refine(isValidIsoDate, 'Enter a valid date.')
      .refine((v) => v >= today, 'The date cannot be in the past.'),
    note: optionalText('Note', 500),
  });
}
export type InquiryFormValues = z.infer<ReturnType<typeof inquiryFormSchema>>;

export function toInquiryInput(v: InquiryFormValues): InquiryInput {
  return {
    quantity: Number(v.quantity),
    deliveryLocation: v.deliveryLocation.trim(),
    neededBy: v.neededBy,
    note: toOptionalString(v.note),
  };
}
