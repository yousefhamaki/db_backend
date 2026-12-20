import { OraclePasswordResetModel } from '../../src/models/passwordReset.model';

describe('OraclePasswordResetModel', () => {
  let connection: { execute: jest.Mock; commit: jest.Mock; rollback: jest.Mock };
  let model: OraclePasswordResetModel;

  const sqlOf = (call: number) => String(connection.execute.mock.calls[call][0]).replace(/\s+/g, ' ');
  const bindsOf = (call: number) => connection.execute.mock.calls[call][1];

  beforeEach(() => {
    connection = {
      execute: jest.fn().mockResolvedValue({ rows: [] }),
      commit: jest.fn().mockResolvedValue(undefined),
      rollback: jest.fn().mockResolvedValue(undefined),
    };
    model = new OraclePasswordResetModel((work) => work(connection as never));
  });

  describe('findUserByUserName', () => {
    it('matches case-insensitively and maps emailVerified to a boolean', async () => {
      connection.execute.mockResolvedValue({ rows: [{ userId: 7, userName: 'a@b.com', emailVerified: 1 }] });

      await expect(model.findUserByUserName('A@B.com')).resolves.toEqual({
        userId: 7,
        userName: 'a@b.com',
        emailVerified: true,
      });
      expect(sqlOf(0)).toContain('UPPER(USER_NAME) = UPPER(:userName)');
      expect(bindsOf(0)).toEqual({ userName: 'A@B.com' });
    });

    it('reports an unverified email as false', async () => {
      connection.execute.mockResolvedValue({ rows: [{ userId: 7, userName: 'a@b.com', emailVerified: 0 }] });
      expect((await model.findUserByUserName('a@b.com'))?.emailVerified).toBe(false);
    });

    it('returns null when there is no user', async () => {
      await expect(model.findUserByUserName('x@b.com')).resolves.toBeNull();
    });
  });

  describe('findUserCredentials', () => {
    it('returns the stored hash, or null', async () => {
      connection.execute.mockResolvedValueOnce({ rows: [{ userId: 7, passwordHash: 'h' }] });
      await expect(model.findUserCredentials(7)).resolves.toEqual({ userId: 7, passwordHash: 'h' });
      await expect(model.findUserCredentials(8)).resolves.toBeNull();
    });
  });

  describe('hasRecentRequest', () => {
    it('is true when a reset was created inside the window', async () => {
      connection.execute.mockResolvedValue({ rows: [{ total: 1 }] });
      await expect(model.hasRecentRequest(7, 60)).resolves.toBe(true);
      expect(bindsOf(0)).toEqual({ userId: 7, seconds: 60 });
    });

    it('is false when there is none', async () => {
      connection.execute.mockResolvedValue({ rows: [{ total: 0 }] });
      await expect(model.hasRecentRequest(7, 60)).resolves.toBe(false);
    });
  });

  describe('createReset', () => {
    it('removes the earlier reset, inserts the new one and commits', async () => {
      await model.createReset(7, 'hash', 10);

      expect(sqlOf(0)).toContain('DELETE FROM PASSWORD_RESETS');
      expect(sqlOf(1)).toContain('INSERT INTO PASSWORD_RESETS');
      expect(bindsOf(1)).toEqual({ userId: 7, codeHash: 'hash', ttlMinutes: 10 });
      expect(connection.commit).toHaveBeenCalled();
    });

    it('rolls back and rethrows when the insert fails', async () => {
      connection.execute.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('ORA-boom'));

      await expect(model.createReset(7, 'hash', 10)).rejects.toThrow('ORA-boom');
      expect(connection.rollback).toHaveBeenCalled();
      expect(connection.commit).not.toHaveBeenCalled();
    });
  });

  describe('findActiveByUserId', () => {
    it('only looks at unverified, unexpired resets under the attempt limit', async () => {
      const record = { resetId: 1, userId: 7, codeHash: 'h' };
      connection.execute.mockResolvedValue({ rows: [record] });

      await expect(model.findActiveByUserId(7, 5)).resolves.toEqual(record);
      expect(sqlOf(0)).toContain("VERIFIED = 'N'");
      expect(sqlOf(0)).toContain('EXPIRES_AT > SYSDATE');
      expect(sqlOf(0)).toContain('ATTEMPTS < :maxAttempts');
      expect(bindsOf(0)).toEqual({ userId: 7, maxAttempts: 5 });
    });

    it('returns null when nothing matches', async () => {
      await expect(model.findActiveByUserId(7, 5)).resolves.toBeNull();
    });
  });

  it('incrementAttempts adds one to the attempt counter', async () => {
    await model.incrementAttempts(40);

    expect(sqlOf(0)).toContain('ATTEMPTS = ATTEMPTS + 1');
    expect(bindsOf(0)).toEqual({ resetId: 40 });
    expect(connection.execute.mock.calls[0][2]).toEqual({ autoCommit: true });
  });

  it('markVerified stores the token hash with its expiry', async () => {
    await model.markVerified(40, 'tokhash', 10);

    expect(sqlOf(0)).toContain("VERIFIED = 'Y'");
    expect(bindsOf(0)).toEqual({ resetId: 40, tokenHash: 'tokhash', ttlMinutes: 10 });
    expect(connection.execute.mock.calls[0][2]).toEqual({ autoCommit: true });
  });

  describe('findVerifiedByTokenHash', () => {
    it('requires a verified reset whose token has not expired', async () => {
      const record = { resetId: 1, userId: 7, codeHash: 'h' };
      connection.execute.mockResolvedValue({ rows: [record] });

      await expect(model.findVerifiedByTokenHash('tokhash')).resolves.toEqual(record);
      expect(sqlOf(0)).toContain("VERIFIED = 'Y'");
      expect(sqlOf(0)).toContain('RESET_TOKEN_EXPIRES_AT > SYSDATE');
    });

    it('returns null when nothing matches', async () => {
      await expect(model.findVerifiedByTokenHash('nope')).resolves.toBeNull();
    });
  });

  describe('updatePasswordAndRevokeSessions', () => {
    it('sets the password, revokes refresh tokens, drops the resets, then commits', async () => {
      await model.updatePasswordAndRevokeSessions(7, 'newhash');

      expect(sqlOf(0)).toContain('UPDATE USERS SET PASSWORD');
      expect(bindsOf(0)).toEqual({ passwordHash: 'newhash', userId: 7 });
      expect(sqlOf(1)).toContain("UPDATE REFRESH_TOKENS SET REVOKED = 'Y'");
      expect(sqlOf(2)).toContain('DELETE FROM PASSWORD_RESETS');
      expect(connection.commit).toHaveBeenCalledTimes(1);
    });

    it('rolls back everything when a step fails', async () => {
      connection.execute.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('ORA-boom'));

      await expect(model.updatePasswordAndRevokeSessions(7, 'newhash')).rejects.toThrow('ORA-boom');
      expect(connection.rollback).toHaveBeenCalled();
      expect(connection.commit).not.toHaveBeenCalled();
    });
  });
});
