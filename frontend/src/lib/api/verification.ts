import type {
  DocumentResponse,
  DocumentType,
  SubmitVerificationResponse,
  VerificationState,
} from '@/types/api';
import { api, uploadWithProgress } from './client';

export const verificationApi = {
  get: () => api.get<VerificationState>('/me/verification'),
  uploadDocument: (type: DocumentType, file: File, onProgress?: (f: number) => void) => {
    const form = new FormData();
    form.append('type', type);
    form.append('file', file);
    return uploadWithProgress<DocumentResponse>('/me/verification/documents', form, onProgress).then(
      (r) => r.document,
    );
  },
  deleteDocument: (id: string) => api.delete(`/me/verification/documents/${encodeURIComponent(id)}`),
  submit: () => api.post<SubmitVerificationResponse>('/me/verification/submit'),
};
