import { PASSWORD_RESET } from '../../../src/constants/passwordReset.constants';
import { ResetTokenDto } from '../../../src/dtos/auth/resetToken.dto';
import { ValidationError } from '../../../src/errors/ValidationError';
import { VerifyResetCodeService } from '../../../src/services/auth/verifyResetCode.service';
import { mockModel, mockSecretHasher, mockSecrets } from '../../support/passwordResetMocks';

describe('VerifyResetCodeService', () => {
  const user = { userId: 7, userName: 'a@b.com', emailVerified: true };
  const reset = { resetId: 40, userId: 7, codeHash: 'h(7:123456)' };
  let model: ReturnType<typeof mockModel>;
  let service: VerifyResetCodeService;

  beforeEach(() => {
    model = mockModel();
    model.findUserByUserName.mockResolvedValue(user);
    model.findActiveByUserId.mockResolvedValue(reset);
    service = new VerifyResetCodeService(model, mockSecrets(), mockSecretHasher());
  });

  it('looks for an active code under the attempt limit', async () => {
    await service.use({ userName: 'a@b.com', code: '123456' });
    expect(model.findActiveByUserId).toHaveBeenCalledWith(7, PASSWORD_RESET.MAX_ATTEMPTS);
  });

  it('returns a reset token and stores only its hash when the code is right', async () => {
    const result = await service.use({ userName: 'a@b.com', code: '123456' });

    expect(result).toBeInstanceOf(ResetTokenDto);
    expect(result.resetToken).toBe('token-raw');
    expect(model.markVerified).toHaveBeenCalledWith(40, 'h(token-raw)', PASSWORD_RESET.RESET_TOKEN_TTL_MINUTES);
    expect(model.incrementAttempts).not.toHaveBeenCalled();
  });

  it('counts the attempt and rejects a wrong code', async () => {
    await expect(service.use({ userName: 'a@b.com', code: '000000' })).rejects.toThrow(
      new ValidationError(PASSWORD_RESET.INVALID_CODE_MESSAGE)
    );
    expect(model.incrementAttempts).toHaveBeenCalledWith(40);
    expect(model.markVerified).not.toHaveBeenCalled();
  });

  it('rejects an unknown email with the same error', async () => {
    model.findUserByUserName.mockResolvedValue(null);

    await expect(service.use({ userName: 'x@b.com', code: '123456' })).rejects.toThrow(PASSWORD_RESET.INVALID_CODE_MESSAGE);
    expect(model.findActiveByUserId).not.toHaveBeenCalled();
  });

  it('rejects when there is no active code (expired, used up or never requested)', async () => {
    model.findActiveByUserId.mockResolvedValue(null);

    await expect(service.use({ userName: 'a@b.com', code: '123456' })).rejects.toBeInstanceOf(ValidationError);
    expect(model.incrementAttempts).not.toHaveBeenCalled();
  });
});
