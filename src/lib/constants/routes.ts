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
  },

  BLOG: {
    INDEX: '/blog',
    POST: (slug: string): string => `/blog/${slug}`,
  },
} as const;
