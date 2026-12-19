import { IMAGE_MIME_TYPES, LIMITS } from './constants';

/** Scale (width, height) so the long side is at most `maxEdge`. Never upscales. */
export function fitWithin(
  width: number,
  height: number,
  maxEdge: number = LIMITS.imageMaxEdge,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 0, height: 0 };
  const long = Math.max(width, height);
  if (long <= maxEdge) return { width, height };
  const scale = maxEdge / long;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Replace the extension of a file name, e.g. "IMG_01.HEIC" + "webp" → "IMG_01.webp". */
export function renameExtension(name: string, ext: string): string {
  const base = name.replace(/\.[^./\\]+$/, '') || 'photo';
  return `${base}.${ext}`;
}

export function isAcceptedImageType(type: string): boolean {
  return (IMAGE_MIME_TYPES as readonly string[]).includes(type);
}

export class ImageProcessingError extends Error {}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Resize (max 1600 px long side) and compress (WebP, or JPEG where WebP encoding
 * is unsupported, at about 80% quality) in the browser before upload.
 * Saves data for farmers on mobile connections.
 */
export async function compressImage(
  file: File,
  { maxEdge = LIMITS.imageMaxEdge, quality = LIMITS.imageQuality }: { maxEdge?: number; quality?: number } = {},
): Promise<File> {
  if (!file.type.startsWith('image/')) {
    throw new ImageProcessingError('Please choose a photo (JPEG, PNG or WebP).');
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageProcessingError(
      'This photo could not be read. Try a JPEG or PNG photo from your camera or gallery.',
    );
  }
  const srcW = bitmap.width;
  const srcH = bitmap.height;
  const { width, height } = fitWithin(srcW, srcH, maxEdge);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ImageProcessingError('Your browser could not process this photo.');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  let blob = await canvasToBlob(canvas, 'image/webp', quality);
  // Some browsers silently fall back to PNG when WebP encoding is unsupported.
  if (!blob || blob.type !== 'image/webp') blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  if (!blob) throw new ImageProcessingError('Your browser could not process this photo.');

  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const out = new File([blob], renameExtension(file.name, ext), { type: blob.type });

  // Keep the original if it was already small, accepted, and needed no resize.
  const resized = width !== srcW || height !== srcH;
  if (!resized && isAcceptedImageType(file.type) && file.size <= out.size) return file;

  if (out.size > LIMITS.imageMaxBytes) {
    throw new ImageProcessingError('This photo is still over 5 MB after compression.');
  }
  return out;
}
