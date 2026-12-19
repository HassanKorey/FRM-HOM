'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

interface ChipsProps {
  /** Accessible group name. */
  legend: string;
  options: readonly { value: string; label: string }[];
  value: string[];
  onChange: (next: string[]) => void;
  error?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  id: string;
}

/** Multi-select as toggle chips (native checkboxes, so keyboard and screen readers just work). */
export function MultiSelectChips({
  legend,
  options,
  value,
  onChange,
  error,
  hint,
  required,
  disabled,
  id,
}: ChipsProps) {
  const toggle = (v: string) =>
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <fieldset
      className="flex flex-col gap-2"
      aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      aria-invalid={error ? true : undefined}
      disabled={disabled}
    >
      <legend className="mb-1.5 text-sm font-semibold text-ink">
        {legend}
        {required ? (
          <span className="text-danger" aria-hidden="true">
            {' '}
            *
          </span>
        ) : null}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const checked = value.includes(o.value);
          return (
            <label
              key={o.value}
              className={cn(
                'relative inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors',
                'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-leaf-600',
                checked
                  ? 'border-leaf-600 bg-leaf-600 text-white'
                  : 'border-line bg-surface text-ink hover:border-leaf-600',
                disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={checked}
                onChange={() => toggle(o.value)}
                name={id}
                value={o.value}
              />
              {checked ? <Check className="size-4" aria-hidden /> : null}
              {o.label}
            </label>
          );
        })}
      </div>
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
