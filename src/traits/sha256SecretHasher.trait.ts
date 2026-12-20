import { createHash, timingSafeEqual } from 'crypto';
import { ISecretHasher } from '../interfaces/passwordReset.interface';

export class Sha256SecretHasher implements ISecretHasher {
  hash(value: string): string {
    return createHash('sha256').update(value, 'utf8').digest('hex');
  }

  matches(a: string, b: string): boolean {
    const left = Buffer.from(a, 'utf8');
    const right = Buffer.from(b, 'utf8');
    return left.length === right.length && timingSafeEqual(left, right);
  }
}
