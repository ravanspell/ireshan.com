'use client';

import { useState } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn } from 'lucide-react';
import Input from '@/components/atoms/Input/Input';
import SubmitButton from '@molecules/SubmitButton/SubmitButton';
import { loginSchema, LoginFormData } from '@modules/auth/auth.dto';

export interface LoginFormProps {
  /**
   * Callback function called when the form is submitted with valid data
   * @param credentials - Object containing email and password
   * @returns Promise resolving to an object with optional errors or error message
   */
  onSubmit: (
    credentials: LoginFormData,
  ) => Promise<{ errors?: Record<string, string>; error?: string }>;
}

/**
 * LoginForm Component
 *
 * A complete login form with client-side validation using React Hook Form and Zod.
 */
const LoginForm = ({ onSubmit }: LoginFormProps) => {
  const [serverError, setServerError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur', // Validates when user leaves a field (better UX)
  });

  /**
   * Handles form submission
   * - Clears previous server errors
   * - Calls the onSubmit callback with typed data
   * - Displays server errors if authentication fails
   *
   * @param data - Validated form data from React Hook Form
   */
  const onFormSubmit = async (data: LoginFormData): Promise<void> => {
    setServerError(undefined);
    setIsSubmitting(true);

    try {
      // Call the server action with typed data
      const result = await onSubmit(data);

      // Display server error if authentication fails
      if (result?.error) {
        setServerError(result.error);
      }
      setIsSubmitting(false);
    } catch (error) {
      // A successful login redirects from the server action, and Next.js
      // rejects the client-side action promise with a NEXT_REDIRECT error.
      // Rethrow it so the router navigates instead of showing an error.
      unstable_rethrow(error);
      setServerError('An unexpected error occurred');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-8 bg-card rounded-lg border border-border shadow-lg">
      {/* Header Section */}
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold text-foreground mb-2">Welcome Back</h1>
        <p className="text-sm text-muted-foreground">Sign in to your account</p>
      </div>

      <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
        {serverError && (
          <div className="p-3 rounded-md bg-destructive/10 border border-destructive/30">
            <p className="text-sm text-destructive">{serverError}</p>
          </div>
        )}

        <Input
          label="Email"
          type="email"
          placeholder="Enter your email"
          disabled={isSubmitting}
          error={errors.email?.message}
          testId="login-email"
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          placeholder="Enter your password"
          disabled={isSubmitting}
          error={errors.password?.message}
          testId="login-password"
          {...register('password')}
        />

        <SubmitButton
          loading={isSubmitting}
          loadingText="Signing in..."
          size="lg"
          className="w-full"
          data-testid="login-submit"
        >
          <LogIn aria-hidden="true" />
          Sign in
        </SubmitButton>
      </form>
    </div>
  );
};

export default LoginForm;
