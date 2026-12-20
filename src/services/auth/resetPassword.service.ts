import { PASSWORD_RESET } from '../../constants/passwordReset.constants';
import { ResetPasswordRequestDto } from '../../dtos/auth/authRequest.dto';
import { MessageDto } from '../../dtos/auth/message.dto';
import { ValidationError } from '../../errors/ValidationError';
import { IPasswordHasher, IPasswordResetModel, ISecretHasher } from '../../interfaces/passwordReset.interface';
import { IService } from '../../interfaces/service.interface';

export class ResetPasswordService implements IService<ResetPasswordRequestDto, MessageDto> {
  constructor(
    private readonly model: IPasswordResetModel,
    private readonly secretHasher: ISecretHasher,
    private readonly passwordHasher: IPasswordHasher
  ) {}

  async use({ resetToken, newPassword }: ResetPasswordRequestDto): Promise<MessageDto> {
    const reset = await this.model.findVerifiedByTokenHash(this.secretHasher.hash(resetToken));
    if (!reset) throw new ValidationError(PASSWORD_RESET.INVALID_RESET_TOKEN_MESSAGE);

    await this.model.updatePasswordAndRevokeSessions(reset.userId, await this.passwordHasher.hash(newPassword));
    return new MessageDto(PASSWORD_RESET.RESET_SUCCESS_MESSAGE);
  }
}
