import { z } from 'zod';

/**
 * Login Validation Schema
 *
 * Shared validation schema for login form used on both client and server.
 * Using a shared schema ensures consistent validation across the application.
 *
 * Validation Rules:
 * - Email: Required, valid email format, trimmed of whitespace
 * - Password: Required
 *
 * @example
 * // Client-side with React Hook Form
 * const { register, handleSubmit } = useForm({
 *   resolver: zodResolver(loginSchema)
 * });
 *
 * @example
 * // Server-side validation
 * const result = loginSchema.safeParse({ email, password });
 * if (!result.success) {
 *   // Handle validation errors
 * }
 */
export const loginSchema = z.object({
  /**
   * User's email address - must be valid email format.
   *
   * Trimmed before the format check, not after: string checks run in chain
   * order, so a trailing `.trim()` would have validated the raw input and
   * rejected " user@example.com ". `z.email()` is piped rather than chained
   * because `.email()` on a string schema is deprecated in Zod 4.
   */
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .pipe(z.email('Please enter a valid email address')),
  password: z.string().min(1, 'Password is required'),
});

/**
 * Login Form Data Type
 *
 * TypeScript type automatically inferred from the login schema.
 * Ensures type safety across the application.
 */
export type LoginFormData = z.infer<typeof loginSchema>;

/** `true` for an absolute `http:` or `https:` URL. */
function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * The signed-in user's profile, stored in their Supabase `user_metadata`.
 * Settings › Account; shared by the form and the server.
 */
export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, 'Display name is required').max(80, 'Use at most 80 characters'),
  /** Empty clears the avatar. */
  avatarUrl: z
    .string()
    .trim()
    .max(2048, 'Use at most 2048 characters')
    .refine((value) => value === '' || isHttpUrl(value), 'Enter a link that starts with https://'),
});

export type UpdateProfileData = z.infer<typeof updateProfileSchema>;

/**
 * A password change. The current password is checked first, so a session
 * left open can't be used to take the account over.
 *
 * 72 is bcrypt's limit, which Supabase Auth enforces.
 */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z
      .string()
      .min(8, 'Use at least 8 characters')
      .max(72, 'Use at most 72 characters'),
    confirmPassword: z.string().min(1, 'Enter the new password again'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: "Passwords don't match",
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'Choose a password different from your current one',
  });

export type ChangePasswordData = z.infer<typeof changePasswordSchema>;
