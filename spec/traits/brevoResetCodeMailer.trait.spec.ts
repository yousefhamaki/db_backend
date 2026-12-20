import { BrevoResetCodeMailer, FetchLike } from '../../src/traits/brevoResetCodeMailer.trait';
import { ConsoleResetCodeMailer } from '../../src/traits/consoleResetCodeMailer.trait';
import { ResetCodeMailerFactory } from '../../src/traits/resetCodeMailerFactory.trait';

describe('BrevoResetCodeMailer', () => {
  const config = { apiKey: 'secret-key', senderEmail: 'no-reply@app.com', senderName: 'App' };
  const okResponse = { ok: true, status: 201, text: async () => '' };

  it('posts the email to the Brevo API with the key in the api-key header', async () => {
    const http = jest.fn().mockResolvedValue(okResponse) as jest.MockedFunction<FetchLike>;

    await new BrevoResetCodeMailer(config, http).sendResetCode('user@b.com', '123456');

    const [url, init] = http.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init.method).toBe('POST');
    expect(init.headers['api-key']).toBe('secret-key');
    const body = JSON.parse(init.body);
    expect(body.sender).toEqual({ name: 'App', email: 'no-reply@app.com' });
    expect(body.to).toEqual([{ email: 'user@b.com' }]);
    expect(body.subject).toContain('123456');
    expect(body.htmlContent).toContain('123456');
    expect(body.textContent).toContain('123456');
  });

  it('throws when Brevo answers with an error, without leaking the code or the key', async () => {
    const http = jest
      .fn()
      .mockResolvedValue({ ok: false, status: 401, text: async () => 'unauthorized' }) as jest.MockedFunction<FetchLike>;

    const error = await new BrevoResetCodeMailer(config, http).sendResetCode('user@b.com', '123456').catch((e) => e);

    expect(error.message).toBe('Brevo rejected the email (HTTP 401): unauthorized');
    expect(error.message).not.toContain('123456');
    expect(error.message).not.toContain('secret-key');
  });
});

describe('ResetCodeMailerFactory', () => {
  beforeEach(() => jest.spyOn(console, 'warn').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('uses Brevo when the key and sender are set', () => {
    expect(ResetCodeMailerFactory.create({ BREVO_API_KEY: 'k', BREVO_SENDER_EMAIL: 'a@b.com' })).toBeInstanceOf(
      BrevoResetCodeMailer
    );
  });

  it.each([{}, { BREVO_API_KEY: 'k' }, { BREVO_SENDER_EMAIL: 'a@b.com' }, { BREVO_API_KEY: ' ', BREVO_SENDER_EMAIL: 'a@b.com' }])(
    'falls back to the console mailer with a warning for %p',
    (env) => {
      expect(ResetCodeMailerFactory.create(env)).toBeInstanceOf(ConsoleResetCodeMailer);
      expect(console.warn).toHaveBeenCalled();
    }
  );
});
