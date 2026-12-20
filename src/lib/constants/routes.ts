/** Every URL the app links or redirects to. Access rules live in `@/lib/routes`. */
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  /** Supabase auth callbacks, e.g. /auth/callback. */
  AUTH: '/auth',
  ERROR: '/error',

  ADMIN: {
    DASHBOARD: '/admin',
    DRAFTS: '/admin/drafts',
    /** Opens on a blank draft. */
    EDITOR: '/admin/editor',
    /** The editor preloaded with an existing post. */
    EDIT_POST: (id: string): string => `${ROUTES.ADMIN.EDITOR}?id=${encodeURIComponent(id)}`,

    SETTINGS: {
      /** Redirects to the first tab, `ACCOUNT`. */
      INDEX: '/admin/settings',
      /** The signed-in user's own profile and password. */
      ACCOUNT: '/admin/settings/account',
      /** Every user, and the roles and permissions they hold. */
      USERS: '/admin/settings/users',
      /** Roles and the permissions they grant. */
      ROLES: '/admin/settings/roles',
    },
  },

  BLOG: {
    INDEX: '/blog',
    POST: (slug: string): string => `/blog/${slug}`,
  },
} as const;
