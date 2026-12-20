import { CircleAlert, CircleCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface FormStatusProps {
  /** Why the last submit failed. Wins over `success`. */
  error?: string | null;
  /** Confirms the last submit, e.g. "Profile saved." */
  success?: string | null;
  className?: string;
  testId?: string;
}

/**
 * The outcome of a form's last submit, beside its button. Announced to screen
 * readers: an error interrupts (`alert`), a success waits its turn (`status`).
 */
const FormStatus = ({ error, success, className, testId }: FormStatusProps) => {
  if (error) {
    return (
      <p
        role="alert"
        data-testid={testId}
        className={cn('text-destructive flex items-center gap-1.5 text-sm', className)}
      >
        <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
        {error}
      </p>
    );
  }

  return (
    // Rendered while empty too, so the live region exists before the message arrives.
    <p
      role="status"
      data-testid={testId}
      className={cn('text-muted-foreground flex items-center gap-1.5 text-sm', className)}
    >
      {success && (
        <>
          <CircleCheck className="text-primary size-4 shrink-0" aria-hidden="true" />
          {success}
        </>
      )}
    </p>
  );
};

export default FormStatus;
