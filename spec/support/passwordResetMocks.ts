import {
  IPasswordHasher,
  IPasswordResetModel,
  IResetCodeMailer,
  IResetSecretGenerator,
  ISecretHasher,
} from '../../src/interfaces/passwordReset.interface';

export const mockModel = (): jest.Mocked<IPasswordResetModel> => ({
  findUserByUserName: jest.fn(),
  findUserCredentials: jest.fn(),
  hasRecentRequest: jest.fn(),
  createReset: jest.fn(),
  findActiveByUserId: jest.fn(),
  incrementAttempts: jest.fn(),
  markVerified: jest.fn(),
  findVerifiedByTokenHash: jest.fn(),
  updatePasswordAndRevokeSessions: jest.fn(),
});

export const mockSecrets = (): jest.Mocked<IResetSecretGenerator> => ({
  generateCode: jest.fn().mockReturnValue('123456'),
  generateToken: jest.fn().mockReturnValue('token-raw'),
});

/** hash(x) -> `h(x)`, so tests can see exactly what was hashed. */
export const mockSecretHasher = (): jest.Mocked<ISecretHasher> => ({
  hash: jest.fn((value: string) => `h(${value})`),
  matches: jest.fn((a: string, b: string) => a === b),
});

export const mockPasswordHasher = (): jest.Mocked<IPasswordHasher> => ({
  hash: jest.fn(async (password: string) => `bcrypt(${password})`),
  compare: jest.fn(),
});

export const mockMailer = (): jest.Mocked<IResetCodeMailer> => ({
  sendResetCode: jest.fn().mockResolvedValue(undefined),
});
