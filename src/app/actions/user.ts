'use server';

import type { ControllerResult } from '@lib/core/base.controller';
import type { UpdateUserAccessData } from '@modules/user/user.dto';

// TODO(settings-backend): forward to `userController` once it exists. Until
// then this refuses, so the access editor never pretends to save.

/** Server Action: Update User Access - replaces a user's roles and direct permissions. */
export async function updateUserAccessAction(
  input: UpdateUserAccessData,
): Promise<ControllerResult<never>> {
  void input;
  return { success: false, error: 'Saving access isn’t connected yet.' };
}
