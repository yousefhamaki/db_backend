/** Validated request shapes for the password endpoints. */

export interface ForgotPasswordRequestDto {
  userName: string;
}

export interface VerifyResetCodeRequestDto {
  userName: string;
  code: string;
}

export interface ResetPasswordRequestDto {
  resetToken: string;
  newPassword: string;
}

export interface ChangePasswordRequestDto {
  currentPassword: string;
  newPassword: string;
}
