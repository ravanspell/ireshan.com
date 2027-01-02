'use client';

import { CircleAlert, X } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/atoms/alert';
import { Button } from '@/components/atoms/button';
import { cn } from '@/lib/utils';

/** What the banner shows. */
export interface BannerNotice {
  message: string;
  /** Shown small, so a user can quote it. */
  code?: string;
  /** The id the server logged the error under (on `SYS-S-0001`). */
  reference?: string;
}

export interface ErrorBannerProps {
  notice: BannerNotice;
  onDismiss: () => void;
  className?: string;
  testId?: string;
}

/**
 * The app-wide failure message, floating at the top of the viewport.
 *
 * Presentational: `ErrorProvider` decides what to show and mounts this. It sits
 * above dialog and sheet overlays, so a failure inside a modal is still seen.
 */
const ErrorBanner = ({ notice, onDismiss, className, testId }: ErrorBannerProps) => (
  // The wrapper lets clicks through; only the alert takes them. The alert opts
  // back in explicitly because an open Radix modal sets `pointer-events: none`
  // on `body`.
  <div
    className={cn(
      'pointer-events-none fixed inset-x-0 top-3 z-100 flex justify-center px-4',
      className,
    )}
  >
    <Alert
      variant="destructive"
      data-testid={testId}
      // `pr-12` keeps the text clear of the dismiss button.
      className="pointer-events-auto max-w-2xl pr-12 shadow-lg"
    >
      <CircleAlert aria-hidden="true" />
      {/* The atom cuts titles to one line; a failure message has to wrap. */}
      <AlertTitle className="line-clamp-none">{notice.message}</AlertTitle>
      {(notice.code || notice.reference) && (
        <AlertDescription className="flex flex-wrap gap-x-3 text-xs">
          {notice.code && <span className="font-mono">{notice.code}</span>}
          {notice.reference && (
            <span>
              Reference: <span className="font-mono">{notice.reference}</span>
            </span>
          )}
        </AlertDescription>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        className="absolute top-2 right-2"
        aria-label="Dismiss"
        onClick={onDismiss}
        data-testid={testId && `${testId}-dismiss`}
      >
        <X aria-hidden="true" />
      </Button>
    </Alert>
  </div>
);

export default ErrorBanner;
