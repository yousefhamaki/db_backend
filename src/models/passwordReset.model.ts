import oracledb from 'oracledb';
import {
  IPasswordResetModel,
  PasswordResetRecord,
  ResetUser,
  UserCredentials,
} from '../interfaces/passwordReset.interface';
import { ConnectionRunner } from './queryHistory.model';

const OBJECT = { outFormat: oracledb.OUT_FORMAT_OBJECT };
const SECONDS_PER_DAY = 86_400;
const MINUTES_PER_DAY = 1_440;

export class OraclePasswordResetModel implements IPasswordResetModel {
  constructor(private readonly run: ConnectionRunner) {}

  findUserByUserName(userName: string): Promise<ResetUser | null> {
    return this.run(async (connection) => {
      const result = await connection.execute<{ userId: number; userName: string; emailVerified: number }>(
        `SELECT USER_ID AS "userId",
                USER_NAME AS "userName",
                CASE WHEN EMAIL_VERIFIED = 'Y' THEN 1 ELSE 0 END AS "emailVerified"
         FROM USERS
         WHERE UPPER(USER_NAME) = UPPER(:userName)
         ORDER BY CASE WHEN USER_NAME = :userName THEN 0 ELSE 1 END
         FETCH FIRST 1 ROWS ONLY`,
        { userName },
        OBJECT
      );
      const row = result.rows?.[0];
      return row ? { userId: row.userId, userName: row.userName, emailVerified: row.emailVerified === 1 } : null;
    });
  }

  findUserCredentials(userId: number): Promise<UserCredentials | null> {
    return this.run(async (connection) => {
      const result = await connection.execute<UserCredentials>(
        `SELECT USER_ID AS "userId", PASSWORD AS "passwordHash" FROM USERS WHERE USER_ID = :userId`,
        { userId },
        OBJECT
      );
      return result.rows?.[0] ?? null;
    });
  }

  hasRecentRequest(userId: number, seconds: number): Promise<boolean> {
    return this.run(async (connection) => {
      const result = await connection.execute<{ total: number }>(
        `SELECT COUNT(*) AS "total" FROM PASSWORD_RESETS
         WHERE USER_ID = :userId AND CREATED_AT > SYSDATE - :seconds / ${SECONDS_PER_DAY}`,
        { userId, seconds },
        OBJECT
      );
      return Number(result.rows?.[0]?.total ?? 0) > 0;
    });
  }

  createReset(userId: number, codeHash: string, ttlMinutes: number): Promise<void> {
    return this.run(async (connection) => {
      try {
        await connection.execute(`DELETE FROM PASSWORD_RESETS WHERE USER_ID = :userId`, { userId });
        await connection.execute(
          `INSERT INTO PASSWORD_RESETS (USER_ID, CODE_HASH, EXPIRES_AT)
           VALUES (:userId, :codeHash, SYSDATE + :ttlMinutes / ${MINUTES_PER_DAY})`,
          { userId, codeHash, ttlMinutes }
        );
        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      }
    });
  }

  findActiveByUserId(userId: number, maxAttempts: number): Promise<PasswordResetRecord | null> {
    return this.run(async (connection) => {
      const result = await connection.execute<PasswordResetRecord>(
        `SELECT RESET_ID AS "resetId", USER_ID AS "userId", CODE_HASH AS "codeHash"
         FROM PASSWORD_RESETS
         WHERE USER_ID = :userId AND VERIFIED = 'N' AND EXPIRES_AT > SYSDATE AND ATTEMPTS < :maxAttempts
         ORDER BY CREATED_AT DESC
         FETCH FIRST 1 ROWS ONLY`,
        { userId, maxAttempts },
        OBJECT
      );
      return result.rows?.[0] ?? null;
    });
  }

  incrementAttempts(resetId: number): Promise<void> {
    return this.run(async (connection) => {
      await connection.execute(
        `UPDATE PASSWORD_RESETS SET ATTEMPTS = ATTEMPTS + 1 WHERE RESET_ID = :resetId`,
        { resetId },
        { autoCommit: true }
      );
    });
  }

  markVerified(resetId: number, tokenHash: string, ttlMinutes: number): Promise<void> {
    return this.run(async (connection) => {
      await connection.execute(
        `UPDATE PASSWORD_RESETS
         SET VERIFIED = 'Y', RESET_TOKEN_HASH = :tokenHash,
             RESET_TOKEN_EXPIRES_AT = SYSDATE + :ttlMinutes / ${MINUTES_PER_DAY}
         WHERE RESET_ID = :resetId`,
        { resetId, tokenHash, ttlMinutes },
        { autoCommit: true }
      );
    });
  }

  findVerifiedByTokenHash(tokenHash: string): Promise<PasswordResetRecord | null> {
    return this.run(async (connection) => {
      const result = await connection.execute<PasswordResetRecord>(
        `SELECT RESET_ID AS "resetId", USER_ID AS "userId", CODE_HASH AS "codeHash"
         FROM PASSWORD_RESETS
         WHERE RESET_TOKEN_HASH = :tokenHash AND VERIFIED = 'Y' AND RESET_TOKEN_EXPIRES_AT > SYSDATE`,
        { tokenHash },
        OBJECT
      );
      return result.rows?.[0] ?? null;
    });
  }

  updatePasswordAndRevokeSessions(userId: number, passwordHash: string): Promise<void> {
    return this.run(async (connection) => {
      try {
        await connection.execute(`UPDATE USERS SET PASSWORD = :passwordHash WHERE USER_ID = :userId`, {
          passwordHash,
          userId,
        });
        await connection.execute(
          `UPDATE REFRESH_TOKENS SET REVOKED = 'Y' WHERE USER_ID = :userId AND REVOKED = 'N'`,
          { userId }
        );
        await connection.execute(`DELETE FROM PASSWORD_RESETS WHERE USER_ID = :userId`, { userId });
        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      }
    });
  }
}
