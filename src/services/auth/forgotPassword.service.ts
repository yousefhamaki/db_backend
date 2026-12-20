import { PASSWORD_RESET } from '../../constants/passwordReset.constants';
import { ForgotPasswordRequestDto } from '../../dtos/auth/authRequest.dto';
import { MessageDto } from '../../dtos/auth/message.dto';
import {
  IPasswordResetModel,
  IResetCodeMailer,
  IResetSecretGenerator,
  ISecretHasher,
} from '../../interfaces/passwordReset.interface';
import { IService } from '../../interfaces/service.interface';

export class ForgotPasswordService implements IService<ForgotPasswordRequestDto, MessageDto> {
  constructor(
    private readonly model: IPasswordResetModel,
    private readonly secrets: IResetSecretGenerator,
    private readonly hasher: ISecretHasher,
    private readonly mailer: IResetCodeMailer
  ) {}

  /** Always answers the same message so the endpoint cannot be used to find out which emails have an account. */
  async use({ userName }: ForgotPasswordRequestDto): Promise<MessageDto> {
    const user = await this.model.findUserByUserName(userName);

    if (user && user.emailVerified && !(await this.isCoolingDown(user.userId))) {
      const code = this.secrets.generateCode();
      await this.model.createReset(
        user.userId,
        this.hasher.hash(`${user.userId}:${code}`),
        PASSWORD_RESET.CODE_TTL_MINUTES
      );
      await this.sendQuietly(user.userName, code);
    }

    return new MessageDto(PASSWORD_RESET.FORGOT_PASSWORD_MESSAGE);
  }

  /**
   * A failed send is logged but not shown to the caller: an error only for existing accounts would reveal
   * which emails are registered. The user can ask for a new code once the cooldown is over.
   */
  private async sendQuietly(to: string, code: string): Promise<void> {
    try {
      await this.mailer.sendResetCode(to, code);
    } catch (error) {
      console.error('[password-reset] failed to send the reset code:', error instanceof Error ? error.message : error);
    }
  }

  private isCoolingDown(userId: number): Promise<boolean> {
    return this.model.hasRecentRequest(userId, PASSWORD_RESET.RESEND_COOLDOWN_SECONDS);
  }
}
