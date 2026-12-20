import {
  ExternalLink,
  FileClock,
  FilePen,
  LayoutDashboard,
  Newspaper,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { ROUTES } from '@/lib/constants/routes';
import { matchesRoute, type RouteMatch } from '@/lib/routes';

/** A link that knows which paths count as "on" it. */
export interface NavLink {
  title: string;
  href: string;
  icon: LucideIcon;
  /** `exact` for `/admin`, which would otherwise match every admin page. */
  match: RouteMatch;
}

export interface AdminNavItem extends NavLink {
  /** Sub-pages: shown as tabs on the section's pages, and as a third breadcrumb. */
  children?: readonly NavLink[];
}

/** Tabs of the settings section. */
export const SETTINGS_NAV: readonly NavLink[] = [
  { title: 'Account', href: ROUTES.ADMIN.SETTINGS.ACCOUNT, icon: UserRound, match: 'prefix' },
  { title: 'Users', href: ROUTES.ADMIN.SETTINGS.USERS, icon: Users, match: 'prefix' },
  { title: 'Roles', href: ROUTES.ADMIN.SETTINGS.ROLES, icon: ShieldCheck, match: 'prefix' },
];

/** Primary CMS navigation. Also the source of the header breadcrumb titles. */
export const ADMIN_NAV: readonly AdminNavItem[] = [
  { title: 'Dashboard', href: ROUTES.ADMIN.DASHBOARD, icon: LayoutDashboard, match: 'exact' },
  { title: 'Drafts', href: ROUTES.ADMIN.DRAFTS, icon: FileClock, match: 'prefix' },
  { title: 'Editor', href: ROUTES.ADMIN.EDITOR, icon: FilePen, match: 'prefix' },
  {
    title: 'Settings',
    href: ROUTES.ADMIN.SETTINGS.INDEX,
    icon: Settings,
    match: 'prefix',
    children: SETTINGS_NAV,
  },
];

/** Links out of the admin to the public site, opened in a new tab. */
export const ADMIN_SITE_LINKS: readonly Omit<NavLink, 'match'>[] = [
  { title: 'View blog', href: ROUTES.BLOG.INDEX, icon: Newspaper },
  { title: 'View site', href: ROUTES.HOME, icon: ExternalLink },
];

export function isNavItemActive(item: Pick<NavLink, 'href' | 'match'>, pathname: string): boolean {
  return matchesRoute(pathname, item.href, item.match);
}
