import { PASSWORD_RESET } from '../../src/constants/passwordReset.constants';
import { BcryptPasswordHasher } from '../../src/traits/bcryptPasswordHasher.trait';
import { ConsoleResetCodeMailer } from '../../src/traits/consoleResetCodeMailer.trait';
import { CryptoResetSecretGenerator } from '../../src/traits/resetSecretGenerator.trait';
import { Sha256SecretHasher } from '../../src/traits/sha256SecretHasher.trait';

describe('CryptoResetSecretGenerator', () => {
  const generator = new CryptoResetSecretGenerator();

  it('makes a code of exactly 6 digits, keeping leading zeros', () => {
    for (let i = 0; i < 200; i++) {
      expect(generator.generateCode()).toMatch(new RegExp(`^\\d{${PASSWORD_RESET.CODE_LENGTH}}$`));
    }
  });

  it('pads a small random number with zeros', () => {
    jest.spyOn(require('crypto'), 'randomInt').mockReturnValueOnce(42);
    expect(generator.generateCode()).toBe('000042');
    jest.restoreAllMocks();
  });

  it('makes a different 64-character hex token each time', () => {
    const first = generator.generateToken();
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(generator.generateToken()).not.toBe(first);
  });
});

describe('Sha256SecretHasher', () => {
  const hasher = new Sha256SecretHasher();

  it('hashes to a stable 64-character hex string', () => {
    expect(hasher.hash('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('matches equal hashes and rejects different or different-length ones', () => {
    expect(hasher.matches(hasher.hash('a'), hasher.hash('a'))).toBe(true);
    expect(hasher.matches(hasher.hash('a'), hasher.hash('b'))).toBe(false);
    expect(hasher.matches('short', hasher.hash('a'))).toBe(false);
  });
});

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher();

  it('hashes a password so that compare accepts it and rejects another', async () => {
    const hash = await hasher.hash('secret123');

    expect(hash).not.toContain('secret123');
    expect(await hasher.compare('secret123', hash)).toBe(true);
    expect(await hasher.compare('other', hash)).toBe(false);
  });
});

describe('ConsoleResetCodeMailer', () => {
  it('writes the recipient and code to the log', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);

    await new ConsoleResetCodeMailer().sendResetCode('a@b.com', '123456');

    expect(log).toHaveBeenCalledWith('[password-reset] a@b.com -> code: 123456');
    log.mockRestore();
  });
});
