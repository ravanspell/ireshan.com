import type { PermissionInfo } from '@modules/permission/permission.model';
import type { RoleOption } from '@modules/role/role.model';

/**
 * User Domain Model
 * The public face of a Supabase Auth user - only what a blog reader may see.
 * Built from `auth.users.raw_user_meta_data`; the email and every other auth
 * column stay behind the repository.
 */
export interface User {
  id: string;
  /** `user_metadata.full_name`. Null when the user has no display name set. */
  name: string | null;
  /** `user_metadata.avatar_url`. Null when unset. */
  avatarUrl: string | null;
}

/**
 * A user as the settings Users tab lists them, for people allowed to manage
 * access. Unlike `User` it carries the email, so it never goes to a public page.
 */
export interface UserAccount {
  id: string;
  email: string;
  /** `user_metadata.full_name`. Null when the user has no display name set. */
  name: string | null;
  /** `user_metadata.avatar_url`. Null when unset. */
  avatarUrl: string | null;
  createdAt: Date;
  /** Null for a user who has never signed in. */
  lastSignInAt: Date | null;
  /** The roles the user holds, with what they grant. */
  roles: RoleOption[];
  /** The permissions granted to the user directly, on top of their roles'. */
  directPermissions: PermissionInfo[];
}

/** Shape `UserRepository` selects from `auth.users`. */
export interface UserRow {
  id: string;
  name: string | null;
  avatar_url: string | null;
}

/** Shape `UserRepository` selects from `auth.users` for the Users tab. */
export interface UserAccountRow {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  created_at: Date;
  last_sign_in_at: Date | null;
}

/** A `UserAccount` without its access, which the role and permission modules add. */
export type UserAccountProfile = Omit<UserAccount, 'roles' | 'directPermissions'>;

export function toUserAccountProfile(row: UserAccountRow): UserAccountProfile {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
    lastSignInAt: row.last_sign_in_at,
  };
}

export function toUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    avatarUrl: row.avatar_url,
  };
}
