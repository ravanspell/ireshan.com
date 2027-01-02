'use client';

import { useContext } from 'react';
import { ErrorHandlerContext } from '@/components/providers/ErrorProvider/ErrorProvider';

/**
 * The app-wide handler for anything a `catch` receives.
 *
 * @example
 * ```ts
 * const handleError = useHandleError();
 *
 * try {
 *   orThrow(await deleteDraftAction(id));
 *   router.refresh();
 * } catch (error) {
 *   handleError(error);
 * }
 *
 * // A code this call site knows better about:
 * handleError(error, { 'PST-C-0001': () => setFocus('slug') });
 * ```
 */
export function useHandleError() {
  const handleError = useContext(ErrorHandlerContext);
  if (!handleError) {
    throw new Error(
      'useHandleError() must be used inside <ErrorProvider> (mounted in the root layout)',
    );
  }
  return handleError;
}
