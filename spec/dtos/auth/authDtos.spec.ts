import { MessageDto } from '../../../src/dtos/auth/message.dto';
import { ResetTokenDto } from '../../../src/dtos/auth/resetToken.dto';

describe('auth DTOs', () => {
  it('MessageDto exposes only the message', () => {
    expect({ ...new MessageDto('hello') }).toEqual({ message: 'hello' });
  });

  it('ResetTokenDto exposes only the reset token', () => {
    expect({ ...new ResetTokenDto('tok') }).toEqual({ resetToken: 'tok' });
  });
});
