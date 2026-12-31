'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import type { Product } from '@/types/api';
import { inquiriesApi } from '@/lib/api/inquiries';
import { isApiError } from '@/lib/api/errors';
import { useMe } from '@/lib/hooks/use-me';
import { formErrorFrom } from '@/lib/form-errors';
import { formatNaira, formatQuantity, todayIso } from '@/lib/format';
import { inquiryFormSchema, toInquiryInput, type InquiryFormValues } from '@/lib/validation/inquiry';
import { Modal } from '@/components/ui/modal';
import { CharCount, FormField, Input, Textarea, describedBy } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';

export function InquiryModal({
  product,
  open,
  onClose,
  onSent,
  defaultLocation,
}: {
  product: Product;
  open: boolean;
  onClose: () => void;
  onSent: () => void;
  defaultLocation?: string;
}) {
  const min = product.minimumOrder ?? 1;
  const today = todayIso();
  const schema = useMemo(() => inquiryFormSchema(min, today), [min, today]);
  const qc = useQueryClient();
  const { data: me } = useMe();
  const individual = me?.accountType === 'individual';
  const [formError, setFormError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InquiryFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { quantity: String(min), deliveryLocation: defaultLocation ?? '', neededBy: '', note: '' },
    mode: 'onBlur',
  });
  const note = useWatch({ control, name: 'note' }) ?? '';

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setConflict(false);
    try {
      await inquiriesApi.create(product.id, toInquiryInput(values));
      void qc.invalidateQueries({ queryKey: ['my-inquiries'] });
      onSent();
    } catch (e) {
      if (isApiError(e) && e.code === 'CONFLICT') {
        setConflict(true);
        return;
      }
      setFormError(formErrorFrom(e, setError, ['quantity', 'deliveryLocation', 'neededBy', 'note']));
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Send an inquiry"
      description={`${product.name} · ${formatNaira(product.price)} per ${product.unit} · from ${product.farmer.farmName}`}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {conflict ? (
          <Alert tone="info" role="alert" title="You already have an open inquiry on this listing">
            Wait for the farmer to reply, or withdraw it from{' '}
            <Link href="/buyer/inquiries" className="link">
              your inquiries
            </Link>
            .
          </Alert>
        ) : null}
        {formError ? (
          <Alert tone="danger" role="alert">
            {formError}
          </Alert>
        ) : null}
        <FormField
          label={`Quantity (${product.unit})`}
          htmlFor="quantity"
          required
          hint={`Minimum order: ${formatQuantity(min, product.unit)}. Available: ${formatQuantity(product.quantityAvailable, product.unit)}.`}
          error={errors.quantity?.message}
        >
          <Input
            id="quantity"
            inputMode="numeric"
            className="max-w-40"
            invalid={!!errors.quantity}
            {...describedBy('quantity', { error: errors.quantity?.message, hint: true })}
            {...register('quantity')}
          />
        </FormField>
        <FormField
          label="Delivery location"
          htmlFor="deliveryLocation"
          required
          hint="Town and state, e.g. Ikeja, Lagos."
          error={errors.deliveryLocation?.message}
        >
          <Input
            id="deliveryLocation"
            invalid={!!errors.deliveryLocation}
            {...describedBy('deliveryLocation', { error: errors.deliveryLocation?.message, hint: true })}
            {...register('deliveryLocation')}
          />
        </FormField>
        <FormField label="Needed by" htmlFor="neededBy" required error={errors.neededBy?.message}>
          <Input
            id="neededBy"
            type="date"
            min={today}
            className="max-w-52"
            invalid={!!errors.neededBy}
            {...describedBy('neededBy', { error: errors.neededBy?.message })}
            {...register('neededBy')}
          />
        </FormField>
        <FormField
          label="Note to the farmer"
          htmlFor="note"
          optional
          hint="Packaging, quality or timing details."
          error={errors.note?.message}
        >
          <Textarea
            id="note"
            rows={3}
            invalid={!!errors.note}
            {...describedBy('note', { error: errors.note?.message, hint: true })}
            {...register('note')}
          />
          <div className="text-right">
            <CharCount value={note} max={500} />
          </div>
        </FormField>
        <p className="text-sm text-muted">
          {individual
            ? 'Your name is shared with the farmer now. Your phone number is shared only if they accept.'
            : 'Your business name is shared with the farmer now. Your contact person and phone number are shared only if they accept.'}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting} loadingText="Sending…">
            Send inquiry
          </Button>
        </div>
      </form>
    </Modal>
  );
}
