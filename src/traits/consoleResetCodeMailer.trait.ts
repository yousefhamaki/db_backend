import { IResetCodeMailer } from '../interfaces/passwordReset.interface';

/**
 * Stand-in until an email provider is wired up (signup does the same with its verification token):
 * the code is written to the server log. Swap this class for a real mailer in passwordReset.route.ts.
 */
export class ConsoleResetCodeMailer implements IResetCodeMailer {
  async sendResetCode(to: string, code: string): Promise<void> {
    console.log(`[password-reset] ${to} -> code: ${code}`);
  }
}
