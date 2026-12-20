'use client';

import { InputHTMLAttributes, forwardRef, useId } from 'react';

/**
 * Props for the Input component
 * Extends all standard HTML input attributes
 */
export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Label text displayed above the input field */
  label?: string;
  /** Error message displayed below the input field. When present, the input shows error styling */
  error?: string;
  /** Help text displayed below the input field, hidden while `error` is shown */
  hint?: string;
  /** Test identifier for automated testing */
  testId?: string;
}

/**
 * Input Component
 *
 * A reusable, accessible input field component with built-in label and error handling.
 * Uses forwardRef to work seamlessly with React Hook Form and other form libraries.
 *
 * @component
 * @example
 * // Basic usage
 * <Input
 *   label="Email"
 *   type="email"
 *   placeholder="Enter your email"
 * />
 *
 * @example
 * // With error
 * <Input
 *   label="Password"
 *   type="password"
 *   error="Password is required"
 * />
 *
 * @example
 * // With React Hook Form
 * <Input
 *   label="Username"
 *   {...register('username')}
 *   error={errors.username?.message}
 * />
 */
const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, testId, id, className = '', ...props }, ref) => {
    // Links the label, error and hint to the field for screen readers.
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const messageId = `${inputId}-message`;
    const message = error ?? hint;

    return (
      <div className="w-full">
        {/* Label - Only rendered if label prop is provided */}
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-foreground mb-2">
            {label}
          </label>
        )}

        {/* Input Field - Styled with error state support */}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          data-testid={testId}
          className={`
            w-full
            px-4
            py-2
            text-sm
            rounded-md
            border
            bg-field
            text-foreground
            border-input
            outline-none
            transition-all
            focus:border-border-stronger
            focus:ring-2
            focus:ring-ring
            disabled:cursor-not-allowed
            disabled:opacity-50
            read-only:text-muted-foreground
            read-only:focus:ring-0
            ${error ? 'border-destructive focus:border-destructive focus:ring-destructive/50' : ''}
            ${className}
          `}
          {...props}
        />

        {/* Error message, or the hint when there is no error */}
        {message && (
          <p
            id={messageId}
            className={`mt-1 text-xs ${error ? 'text-destructive' : 'text-muted-foreground'}`}
          >
            {message}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';

export default Input;
