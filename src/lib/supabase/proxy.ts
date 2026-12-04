import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_COOKIE_OPTIONS } from './session-policy';
import { serverFetch } from './server-fetch';

/**
 * Returns an accessor rather than the response itself: `setAll` runs inside
 * `supabase.auth.*` calls — after this function returns — and replaces `response`
 * rather than mutating it. Call `getResponse()` after the last auth call.
 *
 * @param request - The Next.js request object
 * @returns The Supabase client, and an accessor for the current response
 */
export async function createClient(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global: { fetch: serverFetch },
      cookieOptions: AUTH_COOKIE_OPTIONS,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  return { supabase, getResponse: () => response };
}

/**
 * Supabase only writes auth cookies on a token refresh, so an active session
 * still expires when the cookie from the last refresh runs out. Re-stamping
 * them here turns the fixed lifetime into an idle timeout.
 * Skips cookies Supabase already wrote this request — those are newer.
 */
export function slideAuthCookies(request: NextRequest, response: NextResponse) {
  for (const { name, value } of request.cookies.getAll()) {
    if (!name.startsWith('sb-') || !name.includes('-auth-token')) continue;
    if (response.cookies.has(name)) continue;

    response.cookies.set(name, value, AUTH_COOKIE_OPTIONS);
  }
}
