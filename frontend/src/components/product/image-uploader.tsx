'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Camera, ImagePlus, RotateCw, Star, Trash2 } from 'lucide-react';
import type { ProductImage } from '@/types/api';
import { LIMITS } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { Spinner } from '@/components/ui/spinner';

export type PendingStatus = 'processing' | 'ready' | 'uploading' | 'failed';

export interface PendingImage {
  key: string;
  /** Compressed file, ready to upload (null while processing or if processing failed). */
  file: File | null;
  previewUrl: string;
  status: PendingStatus;
  progress: number;
  error?: string;
}

interface Props {
  images: ProductImage[];
  pending: PendingImage[];
  productName: string;
  onAddFiles: (files: File[]) => void;
  onRemoveImage: (imageId: string) => void;
  onMoveImage: (imageId: string, direction: -1 | 1) => void;
  onMakeCover: (imageId: string) => void;
  onRemovePending: (key: string) => void;
  onRetryPending: (key: string) => void;
  busyImageId?: string | null;
  error?: string | null;
}

/**
 * Photo picker for listings: camera or gallery, up to 6 photos, per-photo
 * progress, remove, reorder (first photo is the cover) and retry on failure.
 */
export function ImageUploader({
  images,
  pending,
  productName,
  onAddFiles,
  onRemoveImage,
  onMoveImage,
  onMakeCover,
  onRemovePending,
  onRetryPending,
  busyImageId,
  error,
}: Props) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const count = images.length + pending.length;
  const remaining = LIMITS.maxImagesPerProduct - count;
  const alt = productName.trim() || 'Listing photo';

  const pick = (input: HTMLInputElement | null) => {
    if (!input?.files) return;
    const files = Array.from(input.files).slice(0, Math.max(0, remaining));
    input.value = '';
    if (files.length) onAddFiles(files);
  };

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-muted">
          {count} of {LIMITS.maxImagesPerProduct} photos. The first photo is the cover.
        </p>
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((img, i) => (
          <li key={img.id} className="card overflow-hidden">
            <div className="relative aspect-[4/3] bg-surface-alt">
              <Image
                src={img.url}
                alt={`${alt}, photo ${i + 1}`}
                fill
                sizes="(min-width: 640px) 240px, 50vw"
                className="object-cover"
              />
              {i === 0 ? (
                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-leaf-600 px-2 py-0.5 text-xs font-semibold text-white">
                  <Star className="size-3" aria-hidden /> Cover
                </span>
              ) : null}
              {busyImageId === img.id ? (
                <span className="absolute inset-0 flex items-center justify-center bg-white/60 text-leaf-700">
                  <Spinner label="Working…" />
                </span>
              ) : null}
            </div>
            <div className="flex items-center justify-between gap-1 p-1.5">
              <div className="flex">
                <IconButton
                  label={`Move photo ${i + 1} earlier`}
                  disabled={i === 0 || !!busyImageId}
                  onClick={() => onMoveImage(img.id, -1)}
                >
                  <ArrowLeft className="size-4" />
                </IconButton>
                <IconButton
                  label={`Move photo ${i + 1} later`}
                  disabled={i === images.length - 1 || !!busyImageId}
                  onClick={() => onMoveImage(img.id, 1)}
                >
                  <ArrowRight className="size-4" />
                </IconButton>
                {i !== 0 ? (
                  <IconButton
                    label={`Make photo ${i + 1} the cover`}
                    disabled={!!busyImageId}
                    onClick={() => onMakeCover(img.id)}
                  >
                    <Star className="size-4" />
                  </IconButton>
                ) : null}
              </div>
              <IconButton
                label={`Remove photo ${i + 1}`}
                disabled={!!busyImageId}
                onClick={() => onRemoveImage(img.id)}
                danger
              >
                <Trash2 className="size-4" />
              </IconButton>
            </div>
          </li>
        ))}

        {pending.map((p, j) => {
          const n = images.length + j + 1;
          return (
            <li key={p.key} className={cn('card overflow-hidden', p.status === 'failed' && 'border-danger')}>
              <div className="relative aspect-[4/3] bg-surface-alt">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview before upload */}
                <img src={p.previewUrl} alt={`${alt}, photo ${n} (not uploaded yet)`} className="size-full object-cover" />
                {images.length === 0 && j === 0 ? (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-leaf-600 px-2 py-0.5 text-xs font-semibold text-white">
                    <Star className="size-3" aria-hidden /> Cover
                  </span>
                ) : null}
                {p.status === 'processing' || p.status === 'uploading' ? (
                  <span className="absolute inset-x-0 bottom-0 bg-white/85 p-2" role="status" aria-live="polite">
                    <span className="block h-1.5 overflow-hidden rounded-full bg-surface-alt">
                      <span
                        className="block h-full bg-leaf-600 transition-[width]"
                        style={{ width: `${p.status === 'processing' ? 10 : Math.round(p.progress * 100)}%` }}
                      />
                    </span>
                    <span className="mt-1 block text-xs text-ink">
                      {p.status === 'processing' ? 'Preparing…' : `Uploading ${Math.round(p.progress * 100)}%`}
                    </span>
                  </span>
                ) : null}
                {p.status === 'ready' ? (
                  <span className="absolute inset-x-0 bottom-0 bg-white/85 px-2 py-1 text-xs text-ink">
                    Uploads when you save
                  </span>
                ) : null}
              </div>
              {p.status === 'failed' ? (
                <p className="flex gap-1 px-2 pt-2 text-xs font-medium text-danger" role="alert">
                  <AlertCircle className="size-3.5 shrink-0" aria-hidden />
                  {p.error ?? 'Upload failed.'}
                </p>
              ) : null}
              <div className="flex items-center justify-between gap-1 p-1.5">
                {p.status === 'failed' && p.file ? (
                  <IconButton label={`Retry uploading photo ${n}`} onClick={() => onRetryPending(p.key)}>
                    <RotateCw className="size-4" />
                  </IconButton>
                ) : (
                  <span />
                )}
                <IconButton
                  label={`Remove photo ${n}`}
                  disabled={p.status === 'uploading'}
                  onClick={() => onRemovePending(p.key)}
                  danger
                >
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            </li>
          );
        })}

        {remaining > 0 ? (
          <li className="flex aspect-[4/3] flex-col items-stretch justify-center gap-2 rounded-brand border-2 border-dashed border-leaf-200 bg-leaf-50 p-3">
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-leaf-600 px-3 text-sm font-semibold text-white hover:bg-leaf-700"
            >
              <ImagePlus className="size-4" aria-hidden /> Add photos
            </button>
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-leaf-600 bg-surface px-3 text-sm font-semibold text-leaf-900 hover:bg-leaf-50"
            >
              <Camera className="size-4" aria-hidden /> Take photo
            </button>
          </li>
        ) : null}
      </ul>

      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => pick(e.currentTarget)}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => pick(e.currentTarget)}
      />
      <p className="mt-2 text-xs text-muted">
        Use real photos of the produce you are selling. Photos are resized in your browser before
        upload to save data.
      </p>
      {error ? (
        <p className="mt-2 text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        'flex size-10 items-center justify-center rounded-full disabled:opacity-35',
        danger ? 'text-danger hover:bg-danger-bg' : 'text-leaf-900 hover:bg-leaf-50',
      )}
    >
      {children}
    </button>
  );
}
