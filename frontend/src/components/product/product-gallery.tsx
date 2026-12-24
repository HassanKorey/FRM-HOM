import Image from 'next/image';
import type { ProductImage } from '@/types/api';

/**
 * Photo gallery with no JavaScript: a horizontal scroll-snap strip, and
 * thumbnail links that jump to each photo. Only the cover loads eagerly.
 */
export function ProductGallery({ images, name }: { images: ProductImage[]; name: string }) {
  if (images.length === 0) return null;
  return (
    <div>
      <div
        className="flex snap-x snap-mandatory overflow-x-auto rounded-brand border border-line bg-leaf-50 [scrollbar-width:none]"
        tabIndex={0}
        aria-label={`Photos of ${name}`}
        role="region"
      >
        {images.map((img, i) => (
          <div key={img.id} id={`photo-${i + 1}`} className="relative aspect-[4/3] w-full shrink-0 snap-center">
            <Image
              src={img.url}
              alt={images.length > 1 ? `${name}, photo ${i + 1} of ${images.length}` : name}
              fill
              sizes="(min-width: 1024px) 600px, 100vw"
              className="object-cover"
              priority={i === 0}
            />
          </div>
        ))}
      </div>
      {images.length > 1 ? (
        <ul className="mt-3 flex gap-2 overflow-x-auto" aria-label="Choose a photo">
          {images.map((img, i) => (
            <li key={img.id} className="shrink-0">
              <a
                href={`#photo-${i + 1}`}
                className="relative block aspect-[4/3] w-20 overflow-hidden rounded-lg border border-line hover:border-leaf-600"
                aria-label={`Show photo ${i + 1}`}
              >
                <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
