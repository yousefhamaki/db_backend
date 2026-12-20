import bcrypt from 'bcryptjs';
import { PASSWORD_RESET } from '../constants/passwordReset.constants';
import { IPasswordHasher } from '../interfaces/passwordReset.interface';

export class BcryptPasswordHasher implements IPasswordHasher {
  hash(password: string): Promise<string> {
    return bcrypt.hash(password, PASSWORD_RESET.BCRYPT_ROUNDS);
  }

  compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}
