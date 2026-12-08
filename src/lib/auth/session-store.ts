import { createClient } from '@lib/supabase/client';

/**
 * Browser session store.
 *
 * One Supabase client and auth listener per tab, shared by every `useSession()` consumer.
 * Presentation only: it tells the UI whether someone is signed in, not their roles or
 * permissions - controllers enforce access with `@Authenticated()`.
 */

/** The user fields the UI may show. */
export interface SessionUser {
  /** Supabase user id. */
  id: string;
  /** Email address, or `null`. */
  email: string | null;
  /** Display name: `full_name`, `name`, or the email's local part. */
  name: string | null;
  /** Avatar URL, or `null`. */
  avatarUrl: string | null;
}

/** Session state. `loading` lets the UI render nothing until the first check finishes. */
export type SessionStatus = 'loading' | 'authenticated' | 'anonymous';

/** What subscribers read. */
export interface SessionSnapshot {
  /** Whether someone is signed in, or still checking. */
  status: SessionStatus;
  /** The signed-in user, or `null`. */
  user: SessionUser | null;
}

// Reused, not rebuilt: `useSyncExternalStore` re-renders on every new reference.
const LOADING: SessionSnapshot = Object.freeze({ status: 'loading', user: null });
const ANONYMOUS: SessionSnapshot = Object.freeze({ status: 'anonymous', user: null });

let snapshot: SessionSnapshot = LOADING;
let started = false;

const listeners = new Set<() => void>();

/**
 * Maps a Supabase user to the fields the UI may show.
 *
 * @param user - The Supabase user
 * @returns The user's display fields
 */
function toSessionUser(user: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): SessionUser {
  const meta = user.user_metadata ?? {};
  const fullName = (meta.full_name ?? meta.name) as string | undefined;

  return {
    id: user.id,
    email: user.email ?? null,
    name: fullName ?? user.email?.split('@')[0] ?? null,
    avatarUrl: (meta.avatar_url as string | undefined) ?? null,
  };
}

/**
 * Replaces the snapshot and notifies subscribers, only when the status or user changed.
 *
 * @param next - The new snapshot
 */
function publish(next: SessionSnapshot) {
  if (next.status === snapshot.status && next.user?.id === snapshot.user?.id) return;

  snapshot = next;
  listeners.forEach((listener) => listener());
}

/** Loads the user and listens for sign-in changes. Runs once per tab and is never torn down. */
function start() {
  if (started) return;
  started = true;

  let supabase: ReturnType<typeof createClient>;
  try {
    supabase = createClient();
  } catch {
    // No Supabase env vars (Storybook, previews): treat as signed out.
    publish(ANONYMOUS);
    return;
  }

  // `getUser()`, not `getSession()`: it revalidates with Supabase.
  supabase.auth
    .getUser()
    .then(({ data }) => {
      publish(data.user ? { status: 'authenticated', user: toSessionUser(data.user) } : ANONYMOUS);
    })
    .catch(() => publish(ANONYMOUS));

  supabase.auth.onAuthStateChange((_event, session) => {
    publish(
      session?.user ? { status: 'authenticated', user: toSessionUser(session.user) } : ANONYMOUS,
    );
  });
}

/**
 * Subscribes to session changes, starting the store on first use.
 *
 * @param listener - Called when the snapshot changes
 * @returns A function that unsubscribes
 */
export function subscribeToSession(listener: () => void): () => void {
  listeners.add(listener);
  start();

  return () => {
    listeners.delete(listener);
  };
}

/**
 * Gets the current snapshot in the browser.
 *
 * @returns The current snapshot
 */
export function getSessionSnapshot(): SessionSnapshot {
  return snapshot;
}

/**
 * Gets the snapshot for server rendering: always `loading`, since that render is shared.
 *
 * @returns The `loading` snapshot
 */
export function getServerSessionSnapshot(): SessionSnapshot {
  return LOADING;
}
