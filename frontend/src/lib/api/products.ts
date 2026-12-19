import type {
  ImagesResponse,
  MyProductsQuery,
  Page,
  Product,
  ProductInput,
  ProductResponse,
  ProductStatus,
} from '@/types/api';
import { LIMITS } from '@/lib/constants';
import { api, uploadWithProgress } from './client';
import { ApiError } from './errors';

const enc = encodeURIComponent;

export const productsApi = {
  mine: (query: MyProductsQuery = {}) =>
    api.get<Page<Product>>('/me/products', { ...query }),

  /**
   * The contract has no GET /v1/me/products/{id}; GET /v1/products/{id} only
   * returns public listings. So we look the product up in the farmer's own list
   * (any status). See docs/DECISIONS.md.
   */
  async mineById(id: string): Promise<Product> {
    for (const status of [undefined, 'archived'] as const) {
      for (let page = 1; page < 100; page++) {
        const res = await productsApi.mine({ status, page, pageSize: LIMITS.maxPageSize });
        const found = res.items.find((p) => p.id === id);
        if (found) return found;
        if (page * res.pageSize >= res.total) break;
      }
    }
    throw new ApiError(404, 'NOT_FOUND', 'We could not find this listing.');
  },

  create: (input: ProductInput) => api.post<ProductResponse>('/products', input).then((r) => r.product),
  update: (id: string, input: ProductInput) =>
    api.put<ProductResponse>(`/products/${enc(id)}`, input).then((r) => r.product),
  setStatus: (id: string, status: Exclude<ProductStatus, 'archived'>) =>
    api.patch<ProductResponse>(`/products/${enc(id)}/status`, { status }).then((r) => r.product),
  archive: (id: string) => api.delete(`/products/${enc(id)}`),

  uploadImages: (id: string, files: File[], onProgress?: (f: number) => void) => {
    const form = new FormData();
    for (const f of files) form.append('files', f);
    return uploadWithProgress<ImagesResponse>(`/products/${enc(id)}/images`, form, onProgress).then(
      (r) => r.images,
    );
  },
  deleteImage: (id: string, imageId: string) => api.delete(`/products/${enc(id)}/images/${enc(imageId)}`),
  reorderImages: (id: string, imageIds: string[]) =>
    api.put<ImagesResponse>(`/products/${enc(id)}/images/order`, { imageIds }).then((r) => r.images),
};
