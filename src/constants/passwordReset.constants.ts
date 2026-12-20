export const PASSWORD_RESET = {
  CODE_LENGTH: 6,
  CODE_TTL_MINUTES: 10,
  RESET_TOKEN_TTL_MINUTES: 10,
  MAX_ATTEMPTS: 5,
  RESEND_COOLDOWN_SECONDS: 60,
  MIN_PASSWORD_LENGTH: 8,
  /** bcrypt only uses the first 72 bytes of a password. */
  MAX_PASSWORD_LENGTH: 72,
  BCRYPT_ROUNDS: 10,
  /** USERS.USER_NAME is VARCHAR2(50). */
  MAX_USER_NAME_LENGTH: 50,
  RESET_TOKEN_BYTES: 32,
  FORGOT_PASSWORD_MESSAGE: 'If the account exists, a reset code has been sent to its email.',
  INVALID_CODE_MESSAGE: 'Invalid or expired code',
  INVALID_RESET_TOKEN_MESSAGE: 'Invalid or expired reset token',
  RESET_SUCCESS_MESSAGE: 'Password has been reset. Please log in with your new password.',
  CHANGE_SUCCESS_MESSAGE: 'Password changed. Please log in again.',
  WRONG_CURRENT_PASSWORD_MESSAGE: 'Current password is incorrect',
} as const;
