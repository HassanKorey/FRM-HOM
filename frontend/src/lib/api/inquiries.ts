import type { Inquiry, InquiryInput, InquiryResponse, InquiryStatus, MyInquiriesQuery, Page } from '@/types/api';
import { api } from './client';

const enc = encodeURIComponent;

export const inquiriesApi = {
  create: (productId: string, input: InquiryInput) =>
    api.post<InquiryResponse>(`/products/${enc(productId)}/inquiries`, input).then((r) => r.inquiry),
  mine: (query: MyInquiriesQuery = {}) => api.get<Page<Inquiry>>('/me/inquiries', { ...query }),
  get: (id: string) => api.get<InquiryResponse>(`/inquiries/${enc(id)}`).then((r) => r.inquiry),
  setStatus: (id: string, status: InquiryStatus) =>
    api.patch<InquiryResponse>(`/inquiries/${enc(id)}/status`, { status }).then((r) => r.inquiry),
};
