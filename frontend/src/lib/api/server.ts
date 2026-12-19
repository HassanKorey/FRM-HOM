/**
 * Server-side fetchers for public pages (server components).
 * They call API_BASE_URL directly (server-only env var) with short revalidation.
 * Never import this file from a client component.
 */
import type { Page, Product, ProductListQuery, ProductResponse } from '@/types/api';
import { buildQuery } from './client';
import { ApiError, toApiError } from './errors';

const REVALIDATE_SECONDS = 30;

function baseUrl(): string {
  return (process.env.API_BASE_URL ?? 'http://localhost:4000').replace(/\/+$/, '');
}

async function serverGet<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl()}/v1${path}`, {
      next: { revalidate: REVALIDATE_SECONDS },
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw ApiError.network();
  }
  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }
  if (!res.ok) throw toApiError(res.status, data);
  return data as T;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: ApiError };

async function settle<T>(p: Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await p };
  } catch (e) {
    return { ok: false, error: e instanceof ApiError ? e : ApiError.network() };
  }
}

export function fetchPublicProducts(query: ProductListQuery = {}): Promise<Result<Page<Product>>> {
  return settle(serverGet<Page<Product>>(`/products${buildQuery({ ...query })}`));
}

/** Returns null when the product does not exist or is not public (404). */
export async function fetchPublicProduct(id: string): Promise<Result<Product | null>> {
  const r = await settle(serverGet<ProductResponse>(`/products/${encodeURIComponent(id)}`));
  if (r.ok) return { ok: true, data: r.data.product };
  if (r.error.status === 404) return { ok: true, data: null };
  return r;
}
