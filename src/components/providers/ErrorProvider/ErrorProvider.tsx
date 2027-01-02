'use client';

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { unstable_rethrow, usePathname, useRouter } from 'next/navigation';
import ErrorBanner, { type BannerNotice } from '@molecules/ErrorBanner/ErrorBanner';
import {
  ActionError,
  failureMessage,
  toFailure,
  type Failure,
} from '@frontend/error-handling/failure';
import { NEXT_PARAM, safeNextPath } from '@lib/auth/redirect';
import { ROUTES } from '@lib/constants/routes';
import type { AnyErrorCode } from '@lib/errors';

/**
 * Client-side failure handling for the whole app, mounted once in the root
 * layout. Components reach it through `useHandleError()`.
 *
 * A caught error becomes a `Failure`, then goes to the first handler for its
 * code:
 *   1. the override passed with that call, if any;
 *   2. the app-wide handler (`appHandlers` below), if any;
 *   3. otherwise the banner at the top of the page.
 *
 * Only this provider renders the banner, so a page never shows two at once.
 *
 * It also catches an `ActionError` that no `catch` handled, as a safety net
 * (see the `unhandledrejection` listener).
 */

/** Handlers keyed by error code. A handler for a code takes the banner's place for that code. */
export type CodeHandlers = Partial<Record<AnyErrorCode, (failure: Failure) => void>>;

/**
 * Handles anything a `catch` received, and returns it as a `Failure`.
 *
 * Next.js navigation signals (`redirect()`, `notFound()`, `unauthorized()`…)
 * are rethrown so Next can act on them; call it first thing in the `catch`.
 */
export type HandleError = (error: unknown, overrides?: CodeHandlers) => Failure;

/** Read it through `useHandleError()`, which throws when the provider is missing. */
export const ErrorHandlerContext = createContext<HandleError | null>(null);

/**
 * The login URL, with `next` set so signing in returns to `path`. Uses the
 * same `next` parameter and `safeNextPath` check as the proxy. A `path` that
 * fails the check (`/login` itself, say) gives plain `/login`.
 */
function loginUrl(path: string): string {
  const next = safeNextPath(path);
  return next ? `${ROUTES.LOGIN}?${NEXT_PARAM}=${encodeURIComponent(next)}` : ROUTES.LOGIN;
}

/** How the app handles these codes everywhere. To change one everywhere, change it here. */
function appHandlers(router: ReturnType<typeof useRouter>): CodeHandlers {
  return {
    // The session is gone (the auth guard's code): go to login, then come back.
    // Read from `window.location`: `useSearchParams()` in the root layout would
    // make every page render on the client unless wrapped in Suspense.
    UNAUTHORIZED: () => router.push(loginUrl(window.location.pathname + window.location.search)),
  };
}

/** A notice on screen. `id` is new for each failure, so the banner remounts (see below). */
type ShownNotice = BannerNotice & { id: number };

const ErrorProvider = ({ children }: { children: ReactNode }) => {
  // One notice at a time: a newer failure replaces the one on screen.
  const [notice, setNotice] = useState<ShownNotice | null>(null);
  const nextId = useRef(0);
  const router = useRouter();
  const handlers = useMemo(() => appHandlers(router), [router]);

  // A notice belongs to the page it was raised on, so navigating clears it.
  // This updates state during render (React's pattern for reacting to a prop
  // change), not in an effect, so the old notice is never painted on the new page.
  const pathname = usePathname();
  const [noticePath, setNoticePath] = useState(pathname);
  if (pathname !== noticePath) {
    setNoticePath(pathname);
    setNotice(null);
  }

  const handleError = useCallback<HandleError>(
    (error, overrides) => {
      unstable_rethrow(error);

      const failure = toFailure(error);
      // The server has already logged and explained an `ActionError`.
      // Anything else is a client-side error that only the console will show.
      if (!(error instanceof ActionError)) console.error('[handleError]', error);

      const { code } = failure;
      const handler = code ? (overrides?.[code] ?? handlers[code]) : undefined;
      if (handler) {
        handler(failure);
      } else {
        setNotice({
          id: ++nextId.current,
          message: failureMessage(failure),
          code,
          reference: failure.ref,
        });
      }
      return failure;
    },
    [handlers],
  );

  // Safety net for an action called with no `catch`. Its rejection would
  // otherwise end up only in the console. Only our own `ActionError`s are taken.
  // Other rejections (browser extensions, third-party scripts) are left alone.
  // A failure inside `startTransition` or a form action never gets here: React
  // sends it to the nearest error boundary.
  useEffect(() => {
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (!(event.reason instanceof ActionError)) return;
      event.preventDefault();
      if (process.env.NODE_ENV !== 'production') {
        console.warn(
          '[handleError] An action failed with no catch. Wrap the call in try/catch ' +
            'and pass the error to handleError().',
          event.reason,
        );
      }
      handleError(event.reason);
    };
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', onUnhandledRejection);
  }, [handleError]);

  return (
    <ErrorHandlerContext.Provider value={handleError}>
      {children}
      {/* Portalled to `body`, and remounted for each failure (`key`). An open
          Radix modal sets `aria-hidden` on every `body` child that existed
          when it opened. A banner node already in place would stay hidden from
          screen readers. A fresh one isn't. */}
      {notice &&
        createPortal(
          <ErrorBanner
            key={notice.id}
            notice={notice}
            onDismiss={() => setNotice(null)}
            testId="error-banner"
          />,
          document.body,
        )}
    </ErrorHandlerContext.Provider>
  );
};

export default ErrorProvider;
