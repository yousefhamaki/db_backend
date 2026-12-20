import { ChangePasswordRequestDto } from '../dtos/auth/authRequest.dto';

export interface ResetUser {
  userId: number;
  userName: string;
  emailVerified: boolean;
}

export interface UserCredentials {
  userId: number;
  passwordHash: string;
}

export interface PasswordResetRecord {
  resetId: number;
  userId: number;
  codeHash: string;
}

export interface ChangePasswordInput {
  userId: number;
  body: ChangePasswordRequestDto;
}

export interface IPasswordResetModel {
  /** Case-insensitive; an exact-case match wins when several users differ only by case. */
  findUserByUserName(userName: string): Promise<ResetUser | null>;
  findUserCredentials(userId: number): Promise<UserCredentials | null>;
  hasRecentRequest(userId: number, seconds: number): Promise<boolean>;
  /** Replaces any earlier reset of the user with a fresh one. */
  createReset(userId: number, codeHash: string, ttlMinutes: number): Promise<void>;
  /** Not yet verified, not expired, fewer than `maxAttempts` wrong codes. */
  findActiveByUserId(userId: number, maxAttempts: number): Promise<PasswordResetRecord | null>;
  incrementAttempts(resetId: number): Promise<void>;
  markVerified(resetId: number, tokenHash: string, ttlMinutes: number): Promise<void>;
  findVerifiedByTokenHash(tokenHash: string): Promise<PasswordResetRecord | null>;
  /** One transaction: set the password, revoke every refresh token, drop the user's reset rows. */
  updatePasswordAndRevokeSessions(userId: number, passwordHash: string): Promise<void>;
}

export interface IResetSecretGenerator {
  generateCode(): string;
  generateToken(): string;
}

export interface ISecretHasher {
  hash(value: string): string;
  matches(a: string, b: string): boolean;
}

export interface IPasswordHasher {
  hash(password: string): Promise<string>;
  compare(password: string, hash: string): Promise<boolean>;
}

export interface IResetCodeMailer {
  sendResetCode(to: string, code: string): Promise<void>;
}
