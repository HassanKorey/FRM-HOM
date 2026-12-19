'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Save, Send } from 'lucide-react';
import type { FarmerProfile, Product, ProductCategory, ProductImage, User } from '@/types/api';
import { productsApi } from '@/lib/api/products';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formErrorFrom } from '@/lib/form-errors';
import {
  ATTRIBUTES_BY_CATEGORY,
  CATEGORIES,
  CATEGORY_LABELS,
  LIMITS,
  NIGERIAN_STATES,
  SEAFOOD_FORMS,
  SEAFOOD_FORM_LABELS,
  UNITS_BY_CATEGORY,
} from '@/lib/constants';
import { compressImage, isAcceptedImageType } from '@/lib/image';
import { formatNaira } from '@/lib/format';
import {
  emptyProductForm,
  fromProduct,
  productFormSchema,
  toProductInput,
  type ProductFormValues,
} from '@/lib/validation/product';
import { CharCount, FormField, Input, Select, Textarea, describedBy } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { ProductStatusBadge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { ImageUploader, type PendingImage } from './image-uploader';

const FIELD_KEYS = [
  'name',
  'category',
  'description',
  'price',
  'unit',
  'quantityAvailable',
  'minimumOrder',
  'location.state',
  'location.town',
  'availableFrom',
  'attributes.breed',
  'attributes.ageMonths',
  'attributes.averageWeightKg',
  'attributes.form',
];

const stateOptions = NIGERIAN_STATES.map((s) => ({ value: s, label: s }));
const categoryOptions = CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }));
const formOptions = SEAFOOD_FORMS.map((f) => ({ value: f, label: SEAFOOD_FORM_LABELS[f] }));

let keySeq = 0;
const nextKey = () => `p${Date.now()}-${keySeq++}`;

/** Merge images from an upload response into the current list (works whether the server returns all or only new images). */
function mergeImages(current: ProductImage[], incoming: ProductImage[]): ProductImage[] {
  const byId = new Map(current.map((i) => [i.id, i]));
  for (const img of incoming) byId.set(img.id, img);
  return [...byId.values()].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function ProductEditor({ user, product }: { user: User; product?: Product }) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const profile = user.profile as FarmerProfile | null;

  const [productId, setProductId] = useState<string | null>(product?.id ?? null);
  const [status, setStatus] = useState(product?.status ?? null);
  const [images, setImages] = useState<ProductImage[]>(product?.images ?? []);
  const [pending, setPending] = useState<PendingImage[]>([]);
  const [busyImageId, setBusyImageId] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState<null | 'draft' | 'publish'>(null);

  // Async upload code needs the latest values without waiting for a re-render,
  // so refs are the source of truth and state mirrors them for rendering.
  const pendingRef = useRef<PendingImage[]>([]);
  const productIdRef = useRef<string | null>(product?.id ?? null);
  const uploading = useRef(false);

  const updatePending = useCallback((fn: (xs: PendingImage[]) => PendingImage[]) => {
    pendingRef.current = fn(pendingRef.current);
    setPending(pendingRef.current);
  }, []);
  const patchPending = useCallback(
    (key: string, patch: Partial<PendingImage>) =>
      updatePending((xs) => xs.map((p) => (p.key === key ? { ...p, ...patch } : p))),
    [updatePending],
  );

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors, isValid },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: product
      ? fromProduct(product)
      : { ...emptyProductForm, location: { state: profile?.state ?? '', town: profile?.town ?? '' } },
    mode: 'onTouched',
  });

  const category = useWatch({ control, name: 'category' }) as ProductCategory | '';
  const unit = useWatch({ control, name: 'unit' });
  const name = useWatch({ control, name: 'name' });
  const description = useWatch({ control, name: 'description' }) ?? '';
  const price = useWatch({ control, name: 'price' });
  const allowedUnits = category ? UNITS_BY_CATEGORY[category] : [];
  const attrFields = category ? ATTRIBUTES_BY_CATEGORY[category] : [];

  // Unit list is filtered by category; clear an invalid unit when the category changes.
  useEffect(() => {
    if (!unit || !category) return;
    if (!(UNITS_BY_CATEGORY[category] as readonly string[]).includes(unit)) {
      setValue('unit', '', { shouldValidate: false });
    }
  }, [category, unit, setValue]);

  // Revoke local previews on unmount.
  useEffect(() => {
    const ref = pendingRef;
    return () => {
      for (const p of ref.current) URL.revokeObjectURL(p.previewUrl);
    };
  }, []);

  /** Upload ready (and optionally failed) photos one at a time. Returns how many are still failed. */
  const uploadQueue = useCallback(
    async (opts: { includeFailed?: boolean } = {}): Promise<number> => {
      const id = productIdRef.current;
      const failedCount = () => pendingRef.current.filter((p) => p.status === 'failed').length;
      if (!id || uploading.current) return failedCount();
      uploading.current = true;
      const attempted = new Set<string>();
      try {
        for (;;) {
          // Items without a file failed while being prepared and cannot be uploaded.
          const next = pendingRef.current.find(
            (p) =>
              p.file &&
              !attempted.has(p.key) &&
              (p.status === 'ready' || (opts.includeFailed && p.status === 'failed')),
          );
          if (!next || !next.file) break;
          attempted.add(next.key);
          patchPending(next.key, { status: 'uploading', progress: 0, error: undefined });
          try {
            const result = await productsApi.uploadImages(id, [next.file], (f) =>
              patchPending(next.key, { progress: f }),
            );
            setImages((cur) => mergeImages(cur, result));
            URL.revokeObjectURL(next.previewUrl);
            updatePending((xs) => xs.filter((p) => p.key !== next.key));
          } catch (e) {
            patchPending(next.key, { status: 'failed', error: errorMessage(e) });
          }
        }
      } finally {
        uploading.current = false;
      }
      return failedCount();
    },
    [patchPending, updatePending],
  );

  async function addFiles(files: File[]) {
    setImageError(null);
    const room = LIMITS.maxImagesPerProduct - images.length - pendingRef.current.length;
    const accepted = files.slice(0, Math.max(0, room));
    if (files.length > room) setImageError(`You can add up to ${LIMITS.maxImagesPerProduct} photos.`);
    const items: PendingImage[] = accepted.map((file) => ({
      key: nextKey(),
      file: null,
      previewUrl: URL.createObjectURL(file),
      status: 'processing',
      progress: 0,
    }));
    updatePending((xs) => [...xs, ...items]);

    await Promise.all(
      accepted.map(async (file, i) => {
        const item = items[i]!;
        try {
          if (!file.type.startsWith('image/') && !isAcceptedImageType(file.type)) {
            throw new Error('Please choose a photo (JPEG, PNG or WebP).');
          }
          const compressed = await compressImage(file);
          URL.revokeObjectURL(item.previewUrl);
          patchPending(item.key, {
            file: compressed,
            previewUrl: URL.createObjectURL(compressed),
            status: 'ready',
          });
        } catch (e) {
          const msg = e instanceof Error ? e.message : 'This photo could not be prepared.';
          patchPending(item.key, { status: 'failed', error: msg });
        }
      }),
    );
    // Listing already saved: upload straight away.
    if (productIdRef.current) await uploadQueue();
  }

  function removePending(key: string) {
    const item = pendingRef.current.find((p) => p.key === key);
    if (item) URL.revokeObjectURL(item.previewUrl);
    updatePending((xs) => xs.filter((p) => p.key !== key));
  }

  async function retryPending(key: string) {
    patchPending(key, { status: 'ready', error: undefined });
    if (productIdRef.current) await uploadQueue();
  }

  async function removeImage(imageId: string) {
    if (!productId) return;
    setImageError(null);
    setBusyImageId(imageId);
    try {
      await productsApi.deleteImage(productId, imageId);
      setImages((xs) => xs.filter((i) => i.id !== imageId).map((img, idx) => ({ ...img, sortOrder: idx })));
    } catch (e) {
      setImageError(errorMessage(e));
    } finally {
      setBusyImageId(null);
    }
  }

  async function reorder(ids: string[], busyId: string) {
    if (!productId) return;
    setImageError(null);
    setBusyImageId(busyId);
    const previous = images;
    // Optimistic.
    setImages(ids.map((id, idx) => ({ ...previous.find((i) => i.id === id)!, sortOrder: idx })));
    try {
      const updated = await productsApi.reorderImages(productId, ids);
      setImages([...updated].sort((a, b) => a.sortOrder - b.sortOrder));
    } catch (e) {
      setImages(previous);
      setImageError(errorMessage(e));
    } finally {
      setBusyImageId(null);
    }
  }

  const moveImage = (imageId: string, dir: -1 | 1) => {
    const ids = images.map((i) => i.id);
    const i = ids.indexOf(imageId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    void reorder(ids, imageId);
  };
  const makeCover = (imageId: string) => {
    const ids = [imageId, ...images.map((i) => i.id).filter((id) => id !== imageId)];
    void reorder(ids, imageId);
  };

  /** Create or update the listing, then upload any waiting photos. Returns the id, or null on failure. */
  async function save(values: ProductFormValues): Promise<string | null> {
    setFormError(null);
    const input = toProductInput(values);
    let id = productIdRef.current;
    try {
      if (id) {
        const updated = await productsApi.update(id, input);
        setStatus(updated.status);
      } else {
        const created = await productsApi.create(input);
        id = created.id;
        setProductId(id);
        productIdRef.current = id;
        setStatus(created.status);
        // Update the URL without remounting, so a reload edits this draft instead of creating another.
        window.history.replaceState(null, '', `/farmer/listings/${id}/edit`);
      }
    } catch (e) {
      if (isApiError(e) && e.code === 'NOT_VERIFIED') {
        setFormError('Only verified farmers can create listings. Check your verification status.');
      } else {
        setFormError(formErrorFrom(e, setError, FIELD_KEYS));
      }
      return null;
    }
    const failed = await uploadQueue({ includeFailed: true });
    await qc.invalidateQueries({ queryKey: ['my-products'] });
    if (failed > 0) {
      setImageError(
        'Your listing details are saved, but some photos did not upload. Retry them or remove them.',
      );
      return null;
    }
    return id;
  }

  const onSaveDraft = handleSubmit(async (values) => {
    setSaving('draft');
    try {
      const id = await save(values);
      if (id) toast.success(status === 'active' ? 'Changes saved.' : 'Draft saved.');
    } finally {
      setSaving(null);
    }
  });

  const onPublish = handleSubmit(async (values) => {
    setSaving('publish');
    try {
      if (images.length + pendingRef.current.filter((p) => p.file).length === 0) {
        setImageError('Add at least one photo before publishing.');
        return;
      }
      const id = await save(values);
      if (!id) return;
      if (status !== 'active') {
        try {
          const published = await productsApi.setStatus(id, 'active');
          setStatus(published.status);
        } catch (e) {
          if (isApiError(e) && e.fields?.images) setImageError(e.fields.images);
          else setFormError(formErrorFrom(e, setError, FIELD_KEYS));
          return;
        }
      }
      await qc.invalidateQueries({ queryKey: ['my-products'] });
      toast.success(status === 'active' ? 'Changes saved.' : 'Published. Your listing is now live.');
      router.push('/farmer/listings');
    } finally {
      setSaving(null);
    }
  });

  const hasPhoto = images.length > 0 || pending.some((p) => p.file && p.status !== 'failed');
  const anyUploading = pending.some((p) => p.status === 'uploading' || p.status === 'processing');
  const canPublish = hasPhoto && isValid && !anyUploading;
  const isLive = status === 'active';

  const field = (n: Parameters<typeof register>[0], err?: string) => ({
    id: n,
    invalid: !!err,
    ...describedBy(n, { error: err }),
    ...register(n),
  });

  return (
    <div className="flex flex-col gap-6">
      {status ? (
        <div className="flex items-center gap-2 text-sm text-muted">
          Status: <ProductStatusBadge status={status} />
        </div>
      ) : null}

      <section className="card p-5 sm:p-6" aria-labelledby="photos-heading">
        <h2 id="photos-heading" className="text-h3">
          Photos
        </h2>
        <p className="mb-4 mt-1 text-sm text-muted">Add 1 to 6 photos. You need at least one to publish.</p>
        <ImageUploader
          images={images}
          pending={pending}
          productName={name ?? ''}
          onAddFiles={(f) => void addFiles(f)}
          onRemoveImage={(id) => void removeImage(id)}
          onMoveImage={moveImage}
          onMakeCover={makeCover}
          onRemovePending={removePending}
          onRetryPending={(k) => void retryPending(k)}
          busyImageId={busyImageId}
          error={imageError}
        />
      </section>

      <form noValidate onSubmit={(e) => e.preventDefault()} className="card flex flex-col gap-5 p-5 sm:p-6">
        <h2 className="text-h3">Details</h2>
        {formError ? (
          <Alert tone="danger" role="alert">
            {formError}
          </Alert>
        ) : null}

        <FormField label="Product name" htmlFor="name" required error={errors.name?.message}>
          <Input placeholder="e.g. Fresh tomatoes" maxLength={80} {...field('name', errors.name?.message)} />
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Category" htmlFor="category" required error={errors.category?.message}>
            <Select placeholder="Choose a category" options={categoryOptions} {...field('category', errors.category?.message)} />
          </FormField>
          <FormField
            label="Unit"
            htmlFor="unit"
            required
            hint={category ? undefined : 'Choose a category first.'}
            error={errors.unit?.message}
          >
            <Select
              placeholder={category ? 'Choose a unit' : '—'}
              options={allowedUnits.map((u) => ({ value: u, label: `per ${u}` }))}
              disabled={!category}
              {...field('unit', errors.unit?.message)}
            />
          </FormField>
        </div>

        <FormField label="Description" htmlFor="description" required error={errors.description?.message}>
          <Textarea
            rows={4}
            placeholder="What it is, how fresh, how it is packed."
            {...field('description', errors.description?.message)}
          />
          <div className="text-right">
            <CharCount value={description} max={1000} />
          </div>
        </FormField>

        <div className="grid gap-5 sm:grid-cols-3">
          <FormField
            label={unit ? `Price per ${unit} (₦)` : 'Price (₦)'}
            htmlFor="price"
            required
            hint={price && /^\d+$/.test(price) ? formatNaira(Number(price)) : 'Whole Naira, no kobo.'}
            error={errors.price?.message}
          >
            <Input inputMode="numeric" placeholder="25000" {...field('price', errors.price?.message)} />
          </FormField>
          <FormField
            label="Quantity available"
            htmlFor="quantityAvailable"
            required
            error={errors.quantityAvailable?.message}
          >
            <Input inputMode="numeric" {...field('quantityAvailable', errors.quantityAvailable?.message)} />
          </FormField>
          <FormField label="Minimum order" htmlFor="minimumOrder" optional error={errors.minimumOrder?.message}>
            <Input inputMode="numeric" {...field('minimumOrder', errors.minimumOrder?.message)} />
          </FormField>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <FormField label="State" htmlFor="location.state" required error={errors.location?.state?.message}>
            <Select placeholder="Choose a state" options={stateOptions} {...field('location.state', errors.location?.state?.message)} />
          </FormField>
          <FormField label="Town" htmlFor="location.town" required error={errors.location?.town?.message}>
            <Input {...field('location.town', errors.location?.town?.message)} />
          </FormField>
          <FormField label="Available from" htmlFor="availableFrom" optional error={errors.availableFrom?.message}>
            <Input type="date" {...field('availableFrom', errors.availableFrom?.message)} />
          </FormField>
        </div>

        {attrFields.length ? (
          <fieldset className="rounded-xl border border-line p-4">
            <legend className="px-1 text-sm font-semibold">{CATEGORY_LABELS[category as ProductCategory]} details</legend>
            <div className="grid gap-5 sm:grid-cols-3">
              {attrFields.includes('breed') ? (
                <FormField label="Breed" htmlFor="attributes.breed" optional error={errors.attributes?.breed?.message}>
                  <Input {...field('attributes.breed', errors.attributes?.breed?.message)} />
                </FormField>
              ) : null}
              {attrFields.includes('ageMonths') ? (
                <FormField label="Age (months)" htmlFor="attributes.ageMonths" optional error={errors.attributes?.ageMonths?.message}>
                  <Input inputMode="numeric" {...field('attributes.ageMonths', errors.attributes?.ageMonths?.message)} />
                </FormField>
              ) : null}
              {attrFields.includes('form') ? (
                <FormField label="Form" htmlFor="attributes.form" optional error={errors.attributes?.form?.message}>
                  <Select placeholder="Choose" options={formOptions} {...field('attributes.form', errors.attributes?.form?.message)} />
                </FormField>
              ) : null}
              {attrFields.includes('averageWeightKg') ? (
                <FormField
                  label="Average weight (kg)"
                  htmlFor="attributes.averageWeightKg"
                  optional
                  error={errors.attributes?.averageWeightKg?.message}
                >
                  <Input inputMode="decimal" {...field('attributes.averageWeightKg', errors.attributes?.averageWeightKg?.message)} />
                </FormField>
              ) : null}
            </div>
          </fieldset>
        ) : null}
      </form>

      <div className="sticky bottom-0 -mx-4 flex flex-col gap-2 border-t border-line bg-bg/95 p-4 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:border-0 sm:bg-transparent sm:p-0">
        <Link href="/farmer/listings" className="link hidden text-sm sm:inline">
          Back to my listings
        </Link>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          {!isLive ? (
            <Button
              variant="secondary"
              onClick={onSaveDraft}
              loading={saving === 'draft'}
              loadingText="Saving…"
              disabled={saving !== null || anyUploading}
              icon={<Save className="size-4" aria-hidden />}
            >
              Save as draft
            </Button>
          ) : null}
          <Button
            onClick={() => void onPublish()}
            loading={saving === 'publish'}
            loadingText={isLive ? 'Saving…' : 'Publishing…'}
            disabled={saving !== null || !canPublish}
            aria-describedby={!canPublish ? 'publish-help' : undefined}
            icon={<Send className="size-4" aria-hidden />}
          >
            {isLive ? 'Save changes' : 'Publish listing'}
          </Button>
        </div>
      </div>
      {!canPublish && !isLive ? (
        <p id="publish-help" className="-mt-4 text-sm text-muted sm:text-right">
          To publish, add at least one photo and fill in all required fields.
        </p>
      ) : null}
    </div>
  );
}
