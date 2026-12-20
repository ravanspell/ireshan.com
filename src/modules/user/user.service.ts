import { BaseService } from '@lib/core/base.service';
import type { Page } from '@lib/pagination';
import type { PermissionService } from '@modules/permission/permission.service';
import type { RoleService } from '@modules/role/role.service';
import { UserRepository } from './user.repository';
import { USERS_PAGE_SIZE, type ListUsersQuery } from './user.dto';
import type { UserAccount } from './user.model';

/**
 * User Service
 * The user module's public entry point for other modules. Users live in
 * Supabase Auth, so this is read-only: profile lookups for display, and the
 * account list for managing access.
 */
export class UserService extends BaseService {
  constructor(
    private userRepository: UserRepository,
    private roleService: RoleService,
    private permissionService: PermissionService,
  ) {
    super();
  }

  /**
   * A user's public profile (name, avatar), or null for an id with no auth
   * user. Public: it backs the author byline on published posts.
   */
  public async getPublicProfile(id: string) {
    return this.userRepository.findById(id);
  }

  /** A page of accounts matching the search, each with their roles and direct grants. */
  public async listAccounts({ q, page }: ListUsersQuery): Promise<Page<UserAccount>> {
    const offset = (page - 1) * USERS_PAGE_SIZE;
    const [profiles, total] = await Promise.all([
      this.userRepository.findAccounts(q, offset, USERS_PAGE_SIZE),
      this.userRepository.countAccounts(q),
    ]);

    const ids = profiles.map((profile) => profile.id);
    const [roles, directPermissions] = await Promise.all([
      this.roleService.getRolesByUser(ids),
      this.permissionService.getDirectPermissionsByUser(ids),
    ]);

    return {
      items: profiles.map((profile) => ({
        ...profile,
        roles: roles.get(profile.id) ?? [],
        directPermissions: directPermissions.get(profile.id) ?? [],
      })),
      total,
      page,
      pageSize: USERS_PAGE_SIZE,
    };
  }
}
