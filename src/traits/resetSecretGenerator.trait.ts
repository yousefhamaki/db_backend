import { randomBytes, randomInt } from 'crypto';
import { PASSWORD_RESET } from '../constants/passwordReset.constants';
import { IResetSecretGenerator } from '../interfaces/passwordReset.interface';

export class CryptoResetSecretGenerator implements IResetSecretGenerator {
  generateCode(): string {
    return randomInt(0, 10 ** PASSWORD_RESET.CODE_LENGTH).toString().padStart(PASSWORD_RESET.CODE_LENGTH, '0');
  }

  generateToken(): string {
    return randomBytes(PASSWORD_RESET.RESET_TOKEN_BYTES).toString('hex');
  }
}
