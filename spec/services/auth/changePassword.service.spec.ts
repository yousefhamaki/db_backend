import { PASSWORD_RESET } from '../../../src/constants/passwordReset.constants';
import { NotFoundError } from '../../../src/errors/NotFoundError';
import { ValidationError } from '../../../src/errors/ValidationError';
import { ChangePasswordService } from '../../../src/services/auth/changePassword.service';
import { mockModel, mockPasswordHasher } from '../../support/passwordResetMocks';

describe('ChangePasswordService', () => {
  const body = { currentPassword: 'oldSecret1', newPassword: 'newSecret1' };
  let model: ReturnType<typeof mockModel>;
  let hasher: ReturnType<typeof mockPasswordHasher>;
  let service: ChangePasswordService;

  beforeEach(() => {
    model = mockModel();
    hasher = mockPasswordHasher();
    model.findUserCredentials.mockResolvedValue({ userId: 7, passwordHash: 'stored-hash' });
    hasher.compare.mockResolvedValue(true);
    service = new ChangePasswordService(model, hasher);
  });

  it('checks the current password against the stored hash', async () => {
    await service.use({ userId: 7, body });
    expect(hasher.compare).toHaveBeenCalledWith('oldSecret1', 'stored-hash');
  });

  it('saves the new password hash and revokes sessions', async () => {
    const result = await service.use({ userId: 7, body });

    expect(model.updatePasswordAndRevokeSessions).toHaveBeenCalledWith(7, 'bcrypt(newSecret1)');
    expect(result.message).toBe(PASSWORD_RESET.CHANGE_SUCCESS_MESSAGE);
  });

  it('rejects a wrong current password with a 400', async () => {
    hasher.compare.mockResolvedValue(false);

    const error = await service.use({ userId: 7, body }).catch((e) => e);

    expect(error).toBeInstanceOf(ValidationError);
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe(PASSWORD_RESET.WRONG_CURRENT_PASSWORD_MESSAGE);
    expect(model.updatePasswordAndRevokeSessions).not.toHaveBeenCalled();
  });

  it('rejects a user that no longer exists', async () => {
    model.findUserCredentials.mockResolvedValue(null);

    await expect(service.use({ userId: 7, body })).rejects.toBeInstanceOf(NotFoundError);
    expect(hasher.compare).not.toHaveBeenCalled();
  });
});
