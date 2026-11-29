import { ROUTES } from '@/lib/constants/routes';

/** `exact` matches the path only; `prefix` also matches paths nested under it. */
export type RouteMatch = 'exact' | 'prefix';

export interface RouteAccess {
  readonly path: string;
  readonly match: RouteMatch;
}

export function matchesRoute(pathname: string, path: string, match: RouteMatch): boolean {
  return pathname === path || (match === 'prefix' && pathname.startsWith(`${path}/`));
}

/**
 * Routes reachable without a session; anything unlisted requires one.
 * Page requests only - Server Actions are authorised in the services.
 */
export const PUBLIC_ROUTE_ACCESS: readonly RouteAccess[] = [
  { path: ROUTES.HOME, match: 'exact' },
  { path: ROUTES.LOGIN, match: 'exact' },
  { path: ROUTES.AUTH, match: 'prefix' },
  { path: ROUTES.ERROR, match: 'exact' },
  { path: ROUTES.BLOG.INDEX, match: 'prefix' },
];

export function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTE_ACCESS.some(({ path, match }) => matchesRoute(pathname, path, match));
}
