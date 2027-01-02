/**
 * Errors not owned by any one module. Unlike a module's codes these carry
 * their messages, because no throw supplies one: the controller and the
 * browser use them as they are.
 *
 * `UNEXPECTED` is what every unforeseen failure becomes on its way to the
 * client: a bug, an outage, a driver error. The real error stays in the server
 * log under the `ref` the failure carries.
 */
export const SYSTEM_ERRORS = {
  UNEXPECTED: { code: 'SYS-S-0001', message: 'Something went wrong. Please try again.' },
  /** Input failed the schema of a controller that has no validation code of its own. */
  INVALID_INPUT: { code: 'SYS-V-0001', message: 'Some of the details are invalid.' },
  /**
   * Raised in the browser only, never by the server: the request didn't reach
   * it, or the answer didn't come back.
   */
  UNREACHABLE: {
    code: 'SYS-E-0001',
    message: 'Couldn’t reach the server. Check your connection and try again.',
  },
} as const;
