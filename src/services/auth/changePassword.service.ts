import { PASSWORD_RESET } from '../../constants/passwordReset.constants';
import { MessageDto } from '../../dtos/auth/message.dto';
import { NotFoundError } from '../../errors/NotFoundError';
import { ValidationError } from '../../errors/ValidationError';
import { ChangePasswordInput, IPasswordHasher, IPasswordResetModel } from '../../interfaces/passwordReset.interface';
import { IService } from '../../interfaces/service.interface';

export class ChangePasswordService implements IService<ChangePasswordInput, MessageDto> {
  constructor(
    private readonly model: IPasswordResetModel,
    private readonly passwordHasher: IPasswordHasher
  ) {}

  /**
   * A wrong current password is a 400, not a 401: mobile clients commonly treat 401 as "session expired"
   * and sign the user out.
   */
  async use({ userId, body }: ChangePasswordInput): Promise<MessageDto> {
    const credentials = await this.model.findUserCredentials(userId);
    if (!credentials) throw new NotFoundError('User not found');

    if (!(await this.passwordHasher.compare(body.currentPassword, credentials.passwordHash))) {
      throw new ValidationError(PASSWORD_RESET.WRONG_CURRENT_PASSWORD_MESSAGE);
    }

    await this.model.updatePasswordAndRevokeSessions(userId, await this.passwordHasher.hash(body.newPassword));
    return new MessageDto(PASSWORD_RESET.CHANGE_SUCCESS_MESSAGE);
  }
}
