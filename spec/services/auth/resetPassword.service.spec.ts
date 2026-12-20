import { PASSWORD_RESET } from '../../../src/constants/passwordReset.constants';
import { ValidationError } from '../../../src/errors/ValidationError';
import { ResetPasswordService } from '../../../src/services/auth/resetPassword.service';
import { mockModel, mockPasswordHasher, mockSecretHasher } from '../../support/passwordResetMocks';

describe('ResetPasswordService', () => {
  let model: ReturnType<typeof mockModel>;
  let service: ResetPasswordService;

  beforeEach(() => {
    model = mockModel();
    model.findVerifiedByTokenHash.mockResolvedValue({ resetId: 40, userId: 7, codeHash: 'x' });
    service = new ResetPasswordService(model, mockSecretHasher(), mockPasswordHasher());
  });

  it('finds the reset by the hash of the token', async () => {
    await service.use({ resetToken: 'tok', newPassword: 'newSecret1' });
    expect(model.findVerifiedByTokenHash).toHaveBeenCalledWith('h(tok)');
  });

  it('saves the bcrypt hash of the new password and revokes sessions', async () => {
    const result = await service.use({ resetToken: 'tok', newPassword: 'newSecret1' });

    expect(model.updatePasswordAndRevokeSessions).toHaveBeenCalledWith(7, 'bcrypt(newSecret1)');
    expect(result.message).toBe(PASSWORD_RESET.RESET_SUCCESS_MESSAGE);
  });

  it('rejects an unknown, expired or already used token without touching the password', async () => {
    model.findVerifiedByTokenHash.mockResolvedValue(null);

    await expect(service.use({ resetToken: 'bad', newPassword: 'newSecret1' })).rejects.toThrow(
      new ValidationError(PASSWORD_RESET.INVALID_RESET_TOKEN_MESSAGE)
    );
    expect(model.updatePasswordAndRevokeSessions).not.toHaveBeenCalled();
  });

  it('lets database errors through', async () => {
    model.updatePasswordAndRevokeSessions.mockRejectedValue(new Error('db down'));
    await expect(service.use({ resetToken: 'tok', newPassword: 'newSecret1' })).rejects.toThrow('db down');
  });
});
