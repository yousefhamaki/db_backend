import { PASSWORD_RESET } from '../constants/passwordReset.constants';
import { IResetCodeMailer } from '../interfaces/passwordReset.interface';

export interface BrevoConfig {
  apiKey: string;
  senderEmail: string;
  senderName: string;
}

export type FetchLike = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string }
) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

const BREVO_SEND_URL = 'https://api.brevo.com/v3/smtp/email';

/** Sends the reset code through Brevo's transactional email API. The sender must be verified in Brevo. */
export class BrevoResetCodeMailer implements IResetCodeMailer {
  constructor(
    private readonly config: BrevoConfig,
    private readonly http: FetchLike = fetch as unknown as FetchLike
  ) {}

  async sendResetCode(to: string, code: string): Promise<void> {
    const response = await this.http(BREVO_SEND_URL, {
      method: 'POST',
      headers: { 'api-key': this.config.apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: this.config.senderName, email: this.config.senderEmail },
        to: [{ email: to }],
        subject: `Your password reset code: ${code}`,
        htmlContent: this.buildHtml(code),
        textContent: this.buildText(code),
      }),
    });

    if (!response.ok) {
      // Never include the code or the key in the error: it ends up in logs.
      throw new Error(`Brevo rejected the email (HTTP ${response.status}): ${(await response.text()).slice(0, 300)}`);
    }
  }

  private buildHtml(code: string): string {
    return (
      `<p>Use this code to reset your password:</p>` +
      `<p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p>` +
      `<p>It expires in ${PASSWORD_RESET.CODE_TTL_MINUTES} minutes. If you did not ask for it, ignore this email.</p>`
    );
  }

  private buildText(code: string): string {
    return (
      `Use this code to reset your password: ${code}\n` +
      `It expires in ${PASSWORD_RESET.CODE_TTL_MINUTES} minutes. If you did not ask for it, ignore this email.`
    );
  }
}
