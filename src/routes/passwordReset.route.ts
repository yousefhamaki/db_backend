import { Router } from 'express';
import { withConnection } from '../db/pool';
import authenticate from '../middleware/authenticate';
import { ValidationMiddleware } from '../middleware/validation.middleware';
import { OraclePasswordResetModel } from '../models/passwordReset.model';
import { BcryptPasswordHasher } from '../traits/bcryptPasswordHasher.trait';
import { ResetCodeMailerFactory } from '../traits/resetCodeMailerFactory.trait';
import { CryptoResetSecretGenerator } from '../traits/resetSecretGenerator.trait';
import { Sha256SecretHasher } from '../traits/sha256SecretHasher.trait';
import { ForgotPasswordService } from '../services/auth/forgotPassword.service';
import { VerifyResetCodeService } from '../services/auth/verifyResetCode.service';
import { ResetPasswordService } from '../services/auth/resetPassword.service';
import { ChangePasswordService } from '../services/auth/changePassword.service';
import { ForgotPasswordController } from '../controllers/auth/forgotPassword.controller';
import { VerifyResetCodeController } from '../controllers/auth/verifyResetCode.controller';
import { ResetPasswordController } from '../controllers/auth/resetPassword.controller';
import { ChangePasswordController } from '../controllers/auth/changePassword.controller';
import { forgotPasswordSchema } from '../validation/auth/forgotPassword.validation';
import { verifyResetCodeSchema } from '../validation/auth/verifyResetCode.validation';
import { resetPasswordSchema } from '../validation/auth/resetPassword.validation';
import { changePasswordSchema } from '../validation/auth/changePassword.validation';

/**
 * @openapi
 * components:
 *   schemas:
 *     ForgotPasswordRequest:
 *       type: object
 *       required: [userName]
 *       properties:
 *         userName: { type: string, format: email, example: user@example.com }
 *     VerifyResetCodeRequest:
 *       type: object
 *       required: [userName, code]
 *       properties:
 *         userName: { type: string, format: email, example: user@example.com }
 *         code: { type: string, example: '482913', description: 'The 6-digit code from the email' }
 *     ResetTokenResponse:
 *       type: object
 *       properties:
 *         resetToken: { type: string, description: 'Valid for 10 minutes, single use. Send it to /auth/reset-password.' }
 *     ResetPasswordRequest:
 *       type: object
 *       required: [resetToken, newPassword]
 *       properties:
 *         resetToken: { type: string }
 *         newPassword: { type: string, format: password, minLength: 8, maxLength: 72 }
 *     ChangePasswordRequest:
 *       type: object
 *       required: [currentPassword, newPassword]
 *       properties:
 *         currentPassword: { type: string, format: password }
 *         newPassword: { type: string, format: password, minLength: 8, maxLength: 72, description: 'Must differ from currentPassword' }
 *     MessageResponse:
 *       type: object
 *       properties:
 *         message: { type: string }
 */
export class PasswordResetRoute {
  readonly router = Router();

  constructor() {
    this.register();
  }

  private register(): void {
    const model = new OraclePasswordResetModel(withConnection);
    const secrets = new CryptoResetSecretGenerator();
    const secretHasher = new Sha256SecretHasher();
    const passwordHasher = new BcryptPasswordHasher();
    const mailer = ResetCodeMailerFactory.create();

    /**
     * @openapi
     * /auth/forgot-password:
     *   post:
     *     tags: [Password]
     *     summary: Email a 6-digit reset code
     *     description: >
     *       Step 1 of 3. Always answers 200 with the same message, whether or not the email has an account.
     *       The code is valid for 10 minutes. Asking again within 60 seconds sends nothing new; a new code replaces the old one.
     *       The code is emailed through Brevo; without Brevo settings it is only written to the server log.
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema: { $ref: '#/components/schemas/ForgotPasswordRequest' }
     *     responses:
     *       200:
     *         description: Always this answer
     *         content:
     *           application/json:
     *             schema: { $ref: '#/components/schemas/MessageResponse' }
     *       400: { description: userName is not a valid email }
     */
    this.router.post(
      '/forgot-password',
      ValidationMiddleware.validate(forgotPasswordSchema, 'body'),
      new ForgotPasswordController(new ForgotPasswordService(model, secrets, secretHasher, mailer)).handle
    );

    /**
     * @openapi
     * /auth/verify-reset-code:
     *   post:
     *     tags: [Password]
     *     summary: Check the emailed code and get a reset token
     *     description: >
     *       Step 2 of 3. After 5 wrong codes the code is dead and a new one must be requested.
     *       A wrong, expired or unknown code all give the same 400.
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema: { $ref: '#/components/schemas/VerifyResetCodeRequest' }
     *     responses:
     *       200:
     *         description: Code accepted
     *         content:
     *           application/json:
     *             schema: { $ref: '#/components/schemas/ResetTokenResponse' }
     *       400: { description: Invalid or expired code, or a malformed request }
     */
    this.router.post(
      '/verify-reset-code',
      ValidationMiddleware.validate(verifyResetCodeSchema, 'body'),
      new VerifyResetCodeController(new VerifyResetCodeService(model, secrets, secretHasher)).handle
    );

    /**
     * @openapi
     * /auth/reset-password:
     *   post:
     *     tags: [Password]
     *     summary: Set a new password with the reset token
     *     description: >
     *       Step 3 of 3. Every refresh token of the user is revoked, so all devices must log in again.
     *       Access tokens already issued keep working until they expire (15 minutes by default).
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema: { $ref: '#/components/schemas/ResetPasswordRequest' }
     *     responses:
     *       200:
     *         description: Password changed
     *         content:
     *           application/json:
     *             schema: { $ref: '#/components/schemas/MessageResponse' }
     *       400: { description: Invalid or expired reset token, or the new password is too short or too long }
     */
    this.router.post(
      '/reset-password',
      ValidationMiddleware.validate(resetPasswordSchema, 'body'),
      new ResetPasswordController(new ResetPasswordService(model, secretHasher, passwordHasher)).handle
    );

    /**
     * @openapi
     * /auth/change-password:
     *   post:
     *     tags: [Password]
     *     summary: Change your password while logged in
     *     description: >
     *       Every refresh token is revoked, so the user must log in again on all devices.
     *       A wrong current password is a 400 (not 401) so apps do not mistake it for an expired session.
     *     security:
     *       - bearerAuth: []
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema: { $ref: '#/components/schemas/ChangePasswordRequest' }
     *     responses:
     *       200:
     *         description: Password changed
     *         content:
     *           application/json:
     *             schema: { $ref: '#/components/schemas/MessageResponse' }
     *       400: { description: Wrong current password, or the new password is invalid or the same as the current one }
     *       401: { description: Unauthorized }
     */
    this.router.post(
      '/change-password',
      authenticate,
      ValidationMiddleware.validate(changePasswordSchema, 'body'),
      new ChangePasswordController(new ChangePasswordService(model, passwordHasher)).handle
    );
  }
}
