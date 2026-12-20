import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { ControllerResult } from '@lib/core/base.controller';

/** What a Server Action resolves with, as a form sees it: success or a failure to show. */
export type ActionResult = ControllerResult<unknown>;

type Failure = Extract<ActionResult, { success: false }>;

/**
 * Shows a failed action's field errors on the form's own fields, and returns
 * the message to show above the button: the action's `error`, the field errors
 * the form has no field for, or `fallback` when there is nothing else to say.
 * Returns null when every message landed on a field.
 *
 * @example
 * ```ts
 * if (!result.success) {
 *   setFormError(applyActionErrors(result, setError, ['name', 'avatarUrl'], 'Could not save.'));
 * }
 * ```
 */
export function applyActionErrors<T extends FieldValues>(
  result: Failure,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
  fallback: string,
): string | null {
  const fieldErrors = Object.entries(result.errors ?? {});
  const unplaced: string[] = [];

  for (const [field, message] of fieldErrors) {
    if ((fields as readonly string[]).includes(field)) {
      setError(field as Path<T>, { type: 'server', message });
    } else {
      unplaced.push(message);
    }
  }

  if (result.error) return result.error;
  if (unplaced.length > 0) return unplaced.join(' ');
  return fieldErrors.length > 0 ? null : fallback;
}
