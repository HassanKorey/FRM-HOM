import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { errorMessage, isApiError } from './api/errors';

/**
 * Handle a failed form submit: put field errors on their fields and return a
 * form-level message (or null when every problem is shown on a field).
 */
export function formErrorFrom<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  knownFields: readonly string[],
): string | null {
  const unmatched = applyServerErrors(error, setError, knownFields);
  if (unmatched.length) return unmatched.join(' ');
  if (isApiError(error) && error.fields && Object.keys(error.fields).length) return null;
  return errorMessage(error);
}

/**
 * Map a 422 response's `error.fields` onto react-hook-form fields.
 * Server keys match request field names (nested keys use dots, e.g. "location.state").
 * Returns messages for keys that do not match a known form field, so the caller
 * can show them in a form-level alert. Never clears the user's input.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  knownFields: readonly string[],
): string[] {
  if (!isApiError(error) || !error.fields) return [];
  const unmatched: string[] = [];
  let focused = false;
  for (const [key, message] of Object.entries(error.fields)) {
    if (knownFields.includes(key)) {
      setError(key as Path<T>, { type: 'server', message }, { shouldFocus: !focused });
      focused = true;
    } else {
      unmatched.push(message);
    }
  }
  return unmatched;
}
