import { type NextRequest, NextResponse } from 'next/server';
import { createClient, slideAuthCookies } from '@lib/supabase/proxy';
import { isSessionPastMaxAge } from '@lib/supabase/session-policy';
import { ROUTES } from '@/lib/constants/routes';
import { isPublicRoute } from '@/lib/routes';
import { NEXT_PARAM, safeNextPath } from '@/lib/auth/redirect';

/**
 * Refreshes the session on protected routes and redirects anonymous visitors
 * to the login page, remembering where they were headed.
 *
 * This is not an authorisation boundary. Server Actions can be called from any
 * route, so access is enforced on the server where data is read and written.
 *
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/proxy
 */
export async function proxy(request: NextRequest) {
  // Public routes skip Supabase entirely: there is no session to refresh, and
  // building the client would replay stale refresh tokens on every request.
  if (isPublicRoute(request.nextUrl.pathname)) {
    return NextResponse.next({ request });
  }

  const { supabase, getResponse } = await createClient(request);

  // Refreshes an expired token and verifies it. A dead session doesn't throw:
  // Supabase clears its cookies, and those changes go out with the response.
  const { data } = await supabase.auth.getClaims();
  let claims = data?.claims ?? null;

  // Enforce an absolute session limit, which Supabase doesn't do by default.
  // Signing out also revokes the refresh token, so copied cookies stop working.
  if (claims && isSessionPastMaxAge(claims)) {
    await supabase.auth.signOut({ scope: 'local' });
    claims = null;
  }

  if (!claims) {
    const url = request.nextUrl.clone();
    url.pathname = ROUTES.LOGIN;
    // The query string belongs to the attempted page, so it moves into `next`.
    url.search = '';

    const attempted = safeNextPath(`${request.nextUrl.pathname}${request.nextUrl.search}`);
    if (attempted) {
      url.searchParams.set(NEXT_PARAM, attempted);
    }

    // A new response starts without cookies, so copy Supabase's changes over -
    // otherwise a dead session's cookies would survive the redirect.
    const redirect = NextResponse.redirect(url);
    for (const cookie of getResponse().cookies.getAll()) {
      redirect.cookies.set(cookie);
    }

    return redirect;
  }

  const response = getResponse();
  slideAuthCookies(request, response);
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimisation files)
     * - favicon.ico, robots.txt, sitemap.xml
     * - static assets by extension (images, .txt, .xml, .webmanifest)
     *
     * Crawlers have no session, so robots.txt and sitemap.xml must stay
     * excluded or they would be redirected to the login page.
     */
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest)$).*)',
  ],
};
