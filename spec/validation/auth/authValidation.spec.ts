import { changePasswordSchema } from '../../../src/validation/auth/changePassword.validation';
import { forgotPasswordSchema } from '../../../src/validation/auth/forgotPassword.validation';
import { resetPasswordSchema } from '../../../src/validation/auth/resetPassword.validation';
import { signupSchema } from '../../../src/validation/auth/signup.validation';
import { verifyResetCodeSchema } from '../../../src/validation/auth/verifyResetCode.validation';

const TOKEN = 'a'.repeat(64);

describe('signupSchema', () => {
  const valid = { userName: 'jane@example.com', password: 'x', fullName: 'Jane', mobile: '+201000000000', country: 'EG' };

  it('accepts a valid payload', () => {
    expect(signupSchema.validate(valid).error).toBeUndefined();
  });

  it('accepts only userName and password', () => {
    expect(signupSchema.validate({ userName: 'jane@example.com', password: 'x' }).error).toBeUndefined();
  });

  it('allows empty or null optional fields', () => {
    expect(signupSchema.validate({ ...valid, fullName: '', mobile: null, country: '' }).error).toBeUndefined();
  });

  it('trims the user name', () => {
    expect(signupSchema.validate({ ...valid, userName: '  jane@example.com ' }).value.userName).toBe('jane@example.com');
  });

  it('keeps the case of the user name so existing logins still match', () => {
    expect(signupSchema.validate({ ...valid, userName: 'Jane@Example.com' }).value.userName).toBe('Jane@Example.com');
  });

  it.each([
    ['not an email', 'jane123'],
    ['missing the domain', 'jane@'],
    ['with spaces inside', 'ja ne@example.com'],
    ['empty', ''],
    ['longer than 50 characters', `${'a'.repeat(45)}@example.com`],
  ])('rejects a user name that is %s', (_label, userName) => {
    expect(signupSchema.validate({ ...valid, userName }).error).toBeDefined();
  });

  it('rejects a missing password and a missing body', () => {
    expect(signupSchema.validate({ userName: 'jane@example.com' }).error).toBeDefined();
    expect(signupSchema.validate(undefined).error).toBeDefined();
  });

  it('rejects values longer than the USERS columns', () => {
    expect(signupSchema.validate({ ...valid, country: 'EGYP' }).error).toBeDefined();
    expect(signupSchema.validate({ ...valid, mobile: '1'.repeat(16) }).error).toBeDefined();
    expect(signupSchema.validate({ ...valid, fullName: 'n'.repeat(51) }).error).toBeDefined();
  });
});

describe('forgotPasswordSchema', () => {
  it('accepts an email', () => {
    expect(forgotPasswordSchema.validate({ userName: 'a@b.com' }).error).toBeUndefined();
  });

  it.each([{}, { userName: 'plain' }, { userName: '' }, undefined])('rejects %p', (payload) => {
    expect(forgotPasswordSchema.validate(payload).error).toBeDefined();
  });
});

describe('verifyResetCodeSchema', () => {
  it('accepts an email and a 6-digit code', () => {
    expect(verifyResetCodeSchema.validate({ userName: 'a@b.com', code: '012345' }).error).toBeUndefined();
  });

  it.each(['12345', '1234567', 'abcdef', '12 456', ''])('rejects the code %p', (code) => {
    expect(verifyResetCodeSchema.validate({ userName: 'a@b.com', code }).error).toBeDefined();
  });

  it('rejects a missing code or user name', () => {
    expect(verifyResetCodeSchema.validate({ userName: 'a@b.com' }).error).toBeDefined();
    expect(verifyResetCodeSchema.validate({ code: '123456' }).error).toBeDefined();
  });
});

describe('resetPasswordSchema', () => {
  it('accepts a 64-char hex token and a password of 8 to 72 characters', () => {
    expect(resetPasswordSchema.validate({ resetToken: TOKEN, newPassword: '12345678' }).error).toBeUndefined();
    expect(resetPasswordSchema.validate({ resetToken: TOKEN, newPassword: 'p'.repeat(72) }).error).toBeUndefined();
  });

  it.each(['short', 'z'.repeat(64), 'a'.repeat(63), ''])('rejects the token %p', (resetToken) => {
    expect(resetPasswordSchema.validate({ resetToken, newPassword: '12345678' }).error).toBeDefined();
  });

  it('rejects a password that is too short, too long or missing', () => {
    expect(resetPasswordSchema.validate({ resetToken: TOKEN, newPassword: '1234567' }).error).toBeDefined();
    expect(resetPasswordSchema.validate({ resetToken: TOKEN, newPassword: 'p'.repeat(73) }).error).toBeDefined();
    expect(resetPasswordSchema.validate({ resetToken: TOKEN }).error).toBeDefined();
  });
});

describe('changePasswordSchema', () => {
  it('accepts a different valid new password', () => {
    expect(changePasswordSchema.validate({ currentPassword: 'old', newPassword: 'newSecret1' }).error).toBeUndefined();
  });

  it('rejects a new password equal to the current one', () => {
    const { error } = changePasswordSchema.validate({ currentPassword: 'sameSecret1', newPassword: 'sameSecret1' });
    expect(error?.message).toContain('must be different');
  });

  it('rejects a short new password and a missing current password', () => {
    expect(changePasswordSchema.validate({ currentPassword: 'old', newPassword: 'short' }).error).toBeDefined();
    expect(changePasswordSchema.validate({ newPassword: 'newSecret1' }).error).toBeDefined();
  });
});
