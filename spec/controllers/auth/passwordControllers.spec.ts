import { Request } from 'express';
import { ChangePasswordController } from '../../../src/controllers/auth/changePassword.controller';
import { ForgotPasswordController } from '../../../src/controllers/auth/forgotPassword.controller';
import { ResetPasswordController } from '../../../src/controllers/auth/resetPassword.controller';
import { VerifyResetCodeController } from '../../../src/controllers/auth/verifyResetCode.controller';
import { mockRes } from '../../support/mockRes';

type Handler = { handle: (req: Request, res: never, next: never) => Promise<void> };

interface Case {
  name: string;
  body: Record<string, unknown>;
  expectedInput: unknown;
  build: (service: { use: jest.Mock }) => Handler;
}

const body = { a: 1 };
const cases: Case[] = [
  { name: 'ForgotPasswordController', body, expectedInput: body, build: (s) => new ForgotPasswordController(s) },
  { name: 'VerifyResetCodeController', body, expectedInput: body, build: (s) => new VerifyResetCodeController(s) },
  { name: 'ResetPasswordController', body, expectedInput: body, build: (s) => new ResetPasswordController(s) },
  {
    name: 'ChangePasswordController',
    body,
    expectedInput: { userId: 3, body },
    build: (s) => new ChangePasswordController(s),
  },
];

describe.each(cases)('$name', ({ body: requestBody, expectedInput, build }) => {
  const req = { user: { userId: 3, userName: 'a@b.com' }, body: requestBody } as unknown as Request;

  it('responds 200 with what the service returns', async () => {
    const data = { message: 'ok' };
    const service = { use: jest.fn().mockResolvedValue(data) };
    const res = mockRes();
    const next = jest.fn();

    await build(service).handle(req, res as never, next as never);

    expect(service.use).toHaveBeenCalledWith(expectedInput);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(data);
    expect(next).not.toHaveBeenCalled();
  });

  it('forwards service errors to next', async () => {
    const error = new Error('boom');
    const service = { use: jest.fn().mockRejectedValue(error) };
    const res = mockRes();
    const next = jest.fn();

    await build(service).handle(req, res as never, next as never);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.json).not.toHaveBeenCalled();
  });
});
