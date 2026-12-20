import { BaseController } from '@lib/core/base.controller';
import { Authenticated } from '@lib/auth/authenticated.decorator';
import { PERMISSIONS } from '@lib/constants/permissions';
import { UserService } from './user.service';
import { listUsersSchema } from './user.dto';

/** Server Action and page handlers for managing users. */
export class UserController extends BaseController {
  constructor(private userService: UserService) {
    super();
  }

  // ---------- Reads ----------

  /** A page of users with their access, for Settings › Users. `query` is `{ q, page }`. */
  @Authenticated({ permissions: [PERMISSIONS.USER_READ] })
  public listUsers(query: unknown) {
    return this.runValidated(listUsersSchema, query, 'Failed to load users', (data) =>
      this.userService.listAccounts(data),
    );
  }
}
