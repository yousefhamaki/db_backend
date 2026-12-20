import { PASSWORD_RESET } from '../../constants/passwordReset.constants';
import { VerifyResetCodeRequestDto } from '../../dtos/auth/authRequest.dto';
import { ResetTokenDto } from '../../dtos/auth/resetToken.dto';
import { ValidationError } from '../../errors/ValidationError';
import { IPasswordResetModel, IResetSecretGenerator, ISecretHasher } from '../../interfaces/passwordReset.interface';
import { IService } from '../../interfaces/service.interface';

export class VerifyResetCodeService implements IService<VerifyResetCodeRequestDto, ResetTokenDto> {
  constructor(
    private readonly model: IPasswordResetModel,
    private readonly secrets: IResetSecretGenerator,
    private readonly hasher: ISecretHasher
  ) {}

  /** Unknown email, no active code, too many tries and a wrong code all fail with the same message. */
  async use({ userName, code }: VerifyResetCodeRequestDto): Promise<ResetTokenDto> {
    const user = await this.model.findUserByUserName(userName);
    if (!user) throw this.invalidCode();

    const reset = await this.model.findActiveByUserId(user.userId, PASSWORD_RESET.MAX_ATTEMPTS);
    if (!reset) throw this.invalidCode();

    if (!this.hasher.matches(this.hasher.hash(`${user.userId}:${code}`), reset.codeHash)) {
      await this.model.incrementAttempts(reset.resetId);
      throw this.invalidCode();
    }

    const resetToken = this.secrets.generateToken();
    await this.model.markVerified(reset.resetId, this.hasher.hash(resetToken), PASSWORD_RESET.RESET_TOKEN_TTL_MINUTES);
    return new ResetTokenDto(resetToken);
  }

  private invalidCode(): ValidationError {
    return new ValidationError(PASSWORD_RESET.INVALID_CODE_MESSAGE);
  }
}
