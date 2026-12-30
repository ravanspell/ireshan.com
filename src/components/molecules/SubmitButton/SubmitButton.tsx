'use client';

import type { ComponentProps, ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/atoms/button';

export interface SubmitButtonProps extends ComponentProps<typeof Button> {
  /**
   * Shows the spinner and disables the button, e.g. react-hook-form's
   * `isSubmitting`. Leave it out in a `<form action={...}>`: the form's own
   * pending state is used then.
   */
  loading?: boolean;
  /** Replaces the children while loading, e.g. "Saving…". */
  loadingText?: ReactNode;
}

/**
 * A form's submit button that shows it is working: a spinner, `aria-busy`, and
 * no second submit while the first is in flight.
 */
const SubmitButton = ({
  loading,
  loadingText,
  disabled,
  children,
  type = 'submit',
  ...props
}: SubmitButtonProps) => {
  const { pending } = useFormStatus();
  const isLoading = loading ?? pending;

  return (
    <Button type={type} disabled={disabled || isLoading} aria-busy={isLoading} {...props}>
      {isLoading && <LoaderCircle className="animate-spin" aria-hidden="true" />}
      {isLoading && loadingText ? loadingText : children}
    </Button>
  );
};

export default SubmitButton;
