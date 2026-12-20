import { PASSWORD_RESET } from '../../../src/constants/passwordReset.constants';
import { MessageDto } from '../../../src/dtos/auth/message.dto';
import { ForgotPasswordService } from '../../../src/services/auth/forgotPassword.service';
import { mockMailer, mockModel, mockSecretHasher, mockSecrets } from '../../support/passwordResetMocks';

describe('ForgotPasswordService', () => {
  const user = { userId: 7, userName: 'a@b.com', emailVerified: true };
  let model: ReturnType<typeof mockModel>;
  let mailer: ReturnType<typeof mockMailer>;
  let service: ForgotPasswordService;

  beforeEach(() => {
    model = mockModel();
    mailer = mockMailer();
    model.findUserByUserName.mockResolvedValue(user);
    model.hasRecentRequest.mockResolvedValue(false);
    service = new ForgotPasswordService(model, mockSecrets(), mockSecretHasher(), mailer);
  });

  it('stores a hashed code for the user and emails the plain code', async () => {
    await service.use({ userName: 'a@b.com' });

    expect(model.createReset).toHaveBeenCalledWith(7, 'h(7:123456)', PASSWORD_RESET.CODE_TTL_MINUTES);
    expect(mailer.sendResetCode).toHaveBeenCalledWith('a@b.com', '123456');
  });

  it('checks the resend cooldown for the user', async () => {
    await service.use({ userName: 'a@b.com' });
    expect(model.hasRecentRequest).toHaveBeenCalledWith(7, PASSWORD_RESET.RESEND_COOLDOWN_SECONDS);
  });

  it('answers with the generic message', async () => {
    const result = await service.use({ userName: 'a@b.com' });

    expect(result).toBeInstanceOf(MessageDto);
    expect(result.message).toBe(PASSWORD_RESET.FORGOT_PASSWORD_MESSAGE);
  });

  it('does nothing, with the same answer, for an unknown email', async () => {
    model.findUserByUserName.mockResolvedValue(null);

    const result = await service.use({ userName: 'nobody@b.com' });

    expect(result.message).toBe(PASSWORD_RESET.FORGOT_PASSWORD_MESSAGE);
    expect(model.createReset).not.toHaveBeenCalled();
    expect(mailer.sendResetCode).not.toHaveBeenCalled();
  });

  it('does nothing for a user whose email is not verified', async () => {
    model.findUserByUserName.mockResolvedValue({ ...user, emailVerified: false });

    await service.use({ userName: 'a@b.com' });

    expect(model.createReset).not.toHaveBeenCalled();
    expect(mailer.sendResetCode).not.toHaveBeenCalled();
  });

  it('does not send a new code while the cooldown is running', async () => {
    model.hasRecentRequest.mockResolvedValue(true);

    const result = await service.use({ userName: 'a@b.com' });

    expect(result.message).toBe(PASSWORD_RESET.FORGOT_PASSWORD_MESSAGE);
    expect(model.createReset).not.toHaveBeenCalled();
    expect(mailer.sendResetCode).not.toHaveBeenCalled();
  });

  it('still answers with the generic message when sending the email fails, and logs the failure without the code', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mailer.sendResetCode.mockRejectedValue(new Error('brevo down'));

    const result = await service.use({ userName: 'a@b.com' });

    expect(result.message).toBe(PASSWORD_RESET.FORGOT_PASSWORD_MESSAGE);
    expect(error).toHaveBeenCalledWith('[password-reset] failed to send the reset code:', 'brevo down');
    expect(JSON.stringify(error.mock.calls)).not.toContain('123456');
    error.mockRestore();
  });

  it('does not email when storing the code fails', async () => {
    model.createReset.mockRejectedValue(new Error('db down'));

    await expect(service.use({ userName: 'a@b.com' })).rejects.toThrow('db down');
    expect(mailer.sendResetCode).not.toHaveBeenCalled();
  });
});
