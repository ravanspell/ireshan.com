/**
 * Sample data for the settings pages' stories.
 */
import type { Page } from '@lib/pagination';
import { SEARCH_RESULT_LIMIT, searchQuerySchema } from '@/lib/search';
import type { PermissionInfo } from '@modules/permission/permission.model';
import { ROLES_PAGE_SIZE, type ListRolesQuery } from '@modules/role/role.dto';
import type { RoleDetail, RoleOption, RoleSummary } from '@modules/role/role.model';
import { USERS_PAGE_SIZE, type ListUsersQuery } from '@modules/user/user.dto';
import type { UserAccount } from '@modules/user/user.model';

/** The catalog in `prisma/reference/10_permissions.sql`, plus the planned `user:*` and `role:*` keys. */
export const MOCK_PERMISSIONS: PermissionInfo[] = [
  { key: 'post:read', description: 'Read any post, drafts included. Published posts are public.' },
  { key: 'post:write', description: 'Create posts and edit their content.' },
  { key: 'post:publish', description: 'Change whether a post is live: publish or unpublish.' },
  { key: 'post:delete', description: 'Permanently delete posts.' },
  { key: 'tag:read', description: 'List tags.' },
  { key: 'tag:write', description: 'Create and rename tags.' },
  { key: 'tag:delete', description: 'Delete tags.' },
  { key: 'media:upload', description: 'Upload images for posts.' },
  { key: 'ai:generate', description: 'Use the AI writing assistant.' },
  { key: 'user:read', description: 'List users and the roles and permissions they hold.' },
  { key: 'user:write', description: 'Give users roles and grant them permissions directly.' },
  { key: 'role:read', description: 'List roles and the permissions they grant.' },
  { key: 'role:write', description: 'Create roles and change their permissions.' },
  { key: 'role:delete', description: 'Delete custom roles.' },
];

/** Looks up mock permissions by key, for roles and grants written as keys. */
function described(keys: readonly string[]): PermissionInfo[] {
  return keys.map(
    (key) =>
      MOCK_PERMISSIONS.find((permission) => permission.key === key) ?? { key, description: null },
  );
}

const ROLE_SEED: Omit<RoleDetail, 'userCount' | 'permissionCount'>[] = [
  {
    id: 'role-admin',
    name: 'admin',
    description: 'Full access. Holds every permission.',
    permissions: MOCK_PERMISSIONS,
    builtIn: true,
    locked: true,
  },
  {
    id: 'role-editor',
    name: 'editor',
    description: 'Writes and edits posts, but cannot publish, unpublish or delete them.',
    permissions: described([
      'post:read',
      'post:write',
      'tag:read',
      'tag:write',
      'media:upload',
      'ai:generate',
    ]),
    builtIn: true,
    locked: false,
  },
  {
    id: 'role-reviewer',
    name: 'reviewer',
    description: 'Reads drafts and decides when they go live.',
    permissions: described(['post:read', 'post:publish', 'tag:read']),
    builtIn: false,
    locked: false,
  },
  {
    id: 'role-support',
    name: 'support',
    description: 'Looks up users and their access, without changing it.',
    permissions: described(['user:read', 'role:read']),
    builtIn: false,
    locked: false,
  },
];

const FIRST_NAMES = [
  'Amara',
  'Bilal',
  'Chen',
  'Dilani',
  'Emil',
  'Farah',
  'Goran',
  'Hana',
  'Ishan',
  'Jonas',
  'Keiko',
  'Lars',
  'Maya',
  'Nuwan',
  'Oksana',
  'Priya',
  'Quentin',
  'Rasa',
  'Sunil',
  'Tomas',
  'Uma',
  'Viktor',
  'Wen',
  'Ximena',
  'Yusuf',
  'Zara',
  'Aiko',
  'Bruno',
  'Chiara',
  'Dev',
];

const LAST_NAMES = [
  'Okafor',
  'Haddad',
  'Liang',
  'Perera',
  'Novak',
  'Rahman',
  'Petrov',
  'Sato',
  'Fernando',
  'Berg',
  'Tanaka',
  'Larsen',
  'Cohen',
  'Silva',
  'Kovalenko',
  'Nair',
  'Dubois',
  'Kaur',
  'Jayasuriya',
  'Horvat',
  'Mendes',
  'Ivanov',
  'Zhou',
  'Ortega',
  'Demir',
  'Ali',
  'Mori',
  'Rossi',
  'Bianchi',
  'Varma',
];

/** Who holds what, by index into the generated users. Everyone else has no access. */
const ACCESS: Record<number, { roles: string[]; direct?: string[] }> = {
  0: { roles: ['role-admin'] },
  1: { roles: ['role-editor'] },
  2: { roles: ['role-editor'], direct: ['post:publish'] },
  3: { roles: ['role-editor', 'role-reviewer'] },
  4: { roles: ['role-reviewer'] },
  5: { roles: ['role-support'] },
  6: { roles: [], direct: ['post:read', 'tag:read'] },
  7: { roles: ['role-editor'] },
};

/** Fixed dates, not `Date.now()`: server and client must render the same text. */
const BASE = Date.UTC(2026, 11, 10, 9, 30);
const DAY = 24 * 60 * 60 * 1000;

export const MOCK_USERS: UserAccount[] = [
  {
    id: '6f1c2b0e-0000-4000-8000-000000000000',
    email: 'test@example.com',
    name: 'Test Admin',
    avatarUrl: null,
    createdAt: new Date(BASE - 120 * DAY),
    lastSignInAt: new Date(BASE),
    roles: [],
    directPermissions: [],
  },
  ...FIRST_NAMES.map((first, index) => {
    const last = LAST_NAMES[index]!;
    return {
      id: `6f1c2b0e-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      email: `${first}.${last}@example.com`.toLowerCase(),
      // Some users never set a display name.
      name: index % 7 === 4 ? null : `${first} ${last}`,
      avatarUrl: null,
      createdAt: new Date(BASE - (90 - index * 2) * DAY),
      // Some users never signed in after signing up.
      lastSignInAt: index % 5 === 3 ? null : new Date(BASE - index * 1.7 * DAY),
      roles: [],
      directPermissions: [],
    };
  }),
].map((user, index) => {
  const access = ACCESS[index];
  return {
    ...user,
    roles: ROLE_SEED.filter((role) => access?.roles.includes(role.id)).map(
      ({ id, name, description, permissions, builtIn }) => ({
        id,
        name,
        description,
        permissions,
        builtIn,
      }),
    ),
    directPermissions: described(access?.direct ?? []),
  };
});

/** Every mock role with its permissions, as the role editor loads one. */
export const MOCK_ROLE_DETAILS: RoleDetail[] = ROLE_SEED.map((role) => ({
  ...role,
  permissionCount: role.permissions.length,
  userCount: MOCK_USERS.filter((user) => user.roles.some(({ id }) => id === role.id)).length,
}));

/** Searches and pages the mock roles the way the Roles tab's query does. */
export function mockRolesPage({ q, page }: ListRolesQuery): Page<RoleSummary> {
  const needle = q.toLowerCase();
  const matches = MOCK_ROLE_DETAILS.filter((role) =>
    `${role.name} ${role.description ?? ''}`.toLowerCase().includes(needle),
  ).map(({ id, name, description, builtIn, locked, permissionCount, userCount }): RoleSummary => ({
    id,
    name,
    description,
    builtIn,
    locked,
    permissionCount,
    userCount,
  }));
  const start = (page - 1) * ROLES_PAGE_SIZE;
  return {
    items: matches.slice(start, start + ROLES_PAGE_SIZE),
    total: matches.length,
    page,
    pageSize: ROLES_PAGE_SIZE,
  };
}

/** Loads a mock role like `getRoleAction`, after a short delay so the loading state shows. */
export async function mockGetRole(id: string) {
  await new Promise((resolve) => setTimeout(resolve, 400));
  const role = MOCK_ROLE_DETAILS.find((candidate) => candidate.id === id);
  return role
    ? { success: true as const, data: role }
    : { success: false as const, error: 'Role not found' };
}

/** Searches and pages `MOCK_USERS` the way the Users tab's query will. */
export function mockUsersPage({ q, page }: ListUsersQuery): Page<UserAccount> {
  const needle = q.toLowerCase();
  const matches = needle
    ? MOCK_USERS.filter(
        (user) => user.email.includes(needle) || (user.name ?? '').toLowerCase().includes(needle),
      )
    : MOCK_USERS;
  const lastPage = Math.max(1, Math.ceil(matches.length / USERS_PAGE_SIZE));
  const current = Math.min(page, lastPage);
  const start = (current - 1) * USERS_PAGE_SIZE;

  return {
    items: matches.slice(start, start + USERS_PAGE_SIZE),
    total: matches.length,
    page: current,
    pageSize: USERS_PAGE_SIZE,
  };
}

/**
 * Searches `items` the way the pickers' Server Actions will: by text, at most
 * `SEARCH_RESULT_LIMIT` results, matches at the start first.
 */
function mockSearch<T>(items: T[], query: string, text: (item: T) => string) {
  const needle = searchQuerySchema.parse(query).toLowerCase();
  const startsWith = (item: T) => text(item).toLowerCase().startsWith(needle);
  const matches = items
    .filter((item) => text(item).toLowerCase().includes(needle))
    .sort((a, b) => Number(startsWith(b)) - Number(startsWith(a)));
  return { success: true as const, data: matches.slice(0, SEARCH_RESULT_LIMIT) };
}

export async function mockSearchPermissions(query: string) {
  return mockSearch(MOCK_PERMISSIONS, query, (p) => `${p.key} ${p.description ?? ''}`);
}

export async function mockSearchRoles(query: string) {
  const options: RoleOption[] = MOCK_ROLE_DETAILS.map(
    ({ id, name, description, permissions, builtIn }) => ({
      id,
      name,
      description,
      permissions,
      builtIn,
    }),
  );
  return mockSearch(options, query, (role) => `${role.name} ${role.description ?? ''}`);
}

/** Resolves like an action that isn't wired up yet, so forms show their error state. */
export async function mockNotConnected() {
  return { success: false as const, error: 'Saving isn’t connected yet.' };
}
