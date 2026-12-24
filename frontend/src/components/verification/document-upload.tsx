'use client';

import { useEffect, useRef, useState } from 'react';
import { FileText, RefreshCw, Trash2, Upload } from 'lucide-react';
import type { RequiredDocument, VerificationDocument } from '@/types/api';
import { verificationApi } from '@/lib/api/verification';
import { errorMessage } from '@/lib/api/errors';
import { DOCUMENT_MIME_TYPES, LIMITS } from '@/lib/constants';
import { compressImage } from '@/lib/image';
import { formatBytes, formatDate } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

interface Props {
  item: RequiredDocument;
  editable: boolean;
  onChange: (doc: VerificationDocument | null) => void;
}

/**
 * One verification document slot: upload, replace, remove.
 * Stored documents are never displayed (no URL exists); only the user's own,
 * just-picked image gets a local preview in this browser session.
 */
export function DocumentUpload({ item, editable, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const doc = item.document;
  const inputId = `doc-${item.type}`;

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  async function handleFile(file: File) {
    setError(null);
    if (!(DOCUMENT_MIME_TYPES as readonly string[]).includes(file.type)) {
      setError('Upload a JPEG, PNG, WebP or PDF file.');
      return;
    }
    let toSend = file;
    // Shrink large photos (keeping them readable) to save data.
    if (file.type.startsWith('image/') && file.size > 1024 * 1024) {
      try {
        toSend = await compressImage(file, { maxEdge: 2000, quality: 0.85 });
      } catch {
        toSend = file;
      }
    }
    if (toSend.size > LIMITS.documentMaxBytes) {
      setError(`This file is ${formatBytes(toSend.size)}. The limit is 8 MB.`);
      return;
    }
    setBusy(true);
    setProgress(0);
    try {
      const uploaded = await verificationApi.uploadDocument(item.type, toSend, setProgress);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(toSend.type.startsWith('image/') ? URL.createObjectURL(toSend) : null);
      onChange(uploaded);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function remove() {
    if (!doc) return;
    setError(null);
    setBusy(true);
    try {
      await verificationApi.deleteDocument(doc.id);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(null);
      onChange(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn('card p-4', error && 'border-danger')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-ink">{item.label}</h3>
          <p className="text-sm text-muted">JPEG, PNG, WebP or PDF, up to 8 MB.</p>
        </div>
        {item.required ? <Badge tone="outline">Required</Badge> : <Badge>Optional</Badge>}
      </div>

      {doc ? (
        <div className="mt-3 flex items-center gap-3 rounded-xl bg-leaf-50 p-3">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview of the user's own file
            <img src={preview} alt="" className="size-12 rounded-lg object-cover" />
          ) : (
            <FileText className="size-8 shrink-0 text-leaf-700" aria-hidden />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{doc.fileName}</p>
            <p className="text-xs text-muted">Uploaded {formatDate(doc.uploadedAt)}</p>
          </div>
        </div>
      ) : null}

      {progress !== null ? (
        <div className="mt-3" role="status" aria-live="polite">
          <div className="h-2 overflow-hidden rounded-full bg-surface-alt">
            <div className="h-full bg-leaf-600 transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <p className="mt-1 text-xs text-muted">Uploading… {Math.round(progress * 100)}%</p>
        </div>
      ) : null}

      {error ? (
        <p className="mt-3 text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {editable ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={DOCUMENT_MIME_TYPES.join(',')}
            className="sr-only"
            aria-label={`${doc ? 'Replace' : 'Upload'} ${item.label}`}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
            disabled={busy}
          />
          <Button
            variant={doc ? 'secondary' : 'primary'}
            size="sm"
            icon={doc ? <RefreshCw className="size-4" aria-hidden /> : <Upload className="size-4" aria-hidden />}
            onClick={() => inputRef.current?.click()}
            loading={busy && progress !== null}
            disabled={busy}
          >
            {doc ? 'Replace' : 'Upload file'}
          </Button>
          {doc ? (
            <Button
              variant="ghost"
              size="sm"
              icon={<Trash2 className="size-4" aria-hidden />}
              onClick={remove}
              disabled={busy}
            >
              Remove
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
