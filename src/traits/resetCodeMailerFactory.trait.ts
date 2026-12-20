import { IResetCodeMailer } from '../interfaces/passwordReset.interface';
import { BrevoResetCodeMailer } from './brevoResetCodeMailer.trait';
import { ConsoleResetCodeMailer } from './consoleResetCodeMailer.trait';

type Env = Record<string, string | undefined>;

export class ResetCodeMailerFactory {
  /** Brevo when BREVO_API_KEY and BREVO_SENDER_EMAIL are set; otherwise the codes only go to the server log. */
  static create(env: Env = process.env): IResetCodeMailer {
    const apiKey = env.BREVO_API_KEY?.trim();
    const senderEmail = env.BREVO_SENDER_EMAIL?.trim();

    if (apiKey && senderEmail) {
      return new BrevoResetCodeMailer({ apiKey, senderEmail, senderName: env.BREVO_SENDER_NAME?.trim() || 'Support' });
    }

    console.warn('[password-reset] BREVO_API_KEY / BREVO_SENDER_EMAIL not set: reset codes will only be logged.');
    return new ConsoleResetCodeMailer();
  }
}
