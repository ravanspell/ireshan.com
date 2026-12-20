'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SETTINGS_NAV, isNavItemActive } from '@molecules/AdminSidebar/admin-nav';
import { cn } from '@/lib/utils';

export interface SettingsNavProps {
  /** Hrefs of the tabs to show, for hiding the ones the user can't open. Omit to show every tab. */
  allowedHrefs?: readonly string[];
}

/**
 * Tabs across the settings pages. Links rather than ARIA tabs: each tab is its
 * own URL, so it can be bookmarked, opened in a new tab and prefetched.
 */
const SettingsNav = ({ allowedHrefs }: SettingsNavProps) => {
  const pathname = usePathname();
  const items = allowedHrefs
    ? SETTINGS_NAV.filter((item) => allowedHrefs.includes(item.href))
    : SETTINGS_NAV;

  return (
    <nav aria-label="Settings" className="border-b border-border">
      {/* Scrolls sideways on narrow screens instead of wrapping. */}
      <ul className="-mb-px flex gap-1 overflow-x-auto">
        {items.map((item) => {
          const active = isNavItemActive(item, pathname);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                data-testid={`settings-nav-${item.title.toLowerCase()}`}
                className={cn(
                  'inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap',
                  'rounded-t-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'border-primary text-foreground'
                    : 'text-muted-foreground hover:border-border-stronger hover:text-foreground border-transparent',
                )}
              >
                <item.icon className="size-4" aria-hidden="true" />
                {item.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default SettingsNav;
