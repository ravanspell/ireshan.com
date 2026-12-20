'use server';

import { authController } from '@lib/composition';
import { redirect } from 'next/navigation';
import type { ControllerResult } from '@lib/core/base.controller';
import type { ChangePasswordData, LoginFormData, UpdateProfileData } from '@modules/auth/auth.dto';
import { ROUTES } from '@/lib/constants/routes';
import { resolveNextPath } from '@/lib/auth/redirect';

/**
 * Server Action: Login
 *
 * Authenticates a user with email and password.
 *
 * @param next - Path to land on after a successful login
 * @param credentials - Object containing email and password
 * @returns Object with errors if validation/authentication fails, otherwise redirects
 */
export async function loginAction(next: string, credentials: LoginFormData) {
  const result = await authController.login(credentials);

  if (!result.success) {
    return {
      error: 'error' in result ? result.error : undefined,
      errors: 'errors' in result ? result.errors : undefined,
    };
  }

  // Outside the failure branch on purpose: `redirect()` signals by throwing,
  // so it must not run inside a try/catch that would swallow it.
  redirect(resolveNextPath(next));
}

/**
 * Server Action: Logout
 *
 * Signs out the current user and redirects to the login page.
 */
export async function logoutAction() {
  // Execute logout via controller
  const result = await authController.logout();

  // Return error if logout failed
  if (!result.success) {
    return {
      error: result.error,
    };
  }

  // Redirect to login page on successful logout
  redirect(ROUTES.LOGIN);
}

// TODO(settings-backend): forward to `authController` once it can update the
// profile and password. Until then these refuse, so the forms never pretend to save.

/** Server Action: Update Profile - the signed-in user's display name and avatar. */
export async function updateProfileAction(
  input: UpdateProfileData,
): Promise<ControllerResult<never>> {
  void input;
  return { success: false, error: 'Saving your profile isn’t connected yet.' };
}

/** Server Action: Change Password - after checking the current one. */
export async function changePasswordAction(
  input: ChangePasswordData,
): Promise<ControllerResult<never>> {
  void input;
  return { success: false, error: 'Changing your password isn’t connected yet.' };
}
