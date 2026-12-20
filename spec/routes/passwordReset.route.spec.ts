import authenticate from '../../src/middleware/authenticate';
import { PasswordResetRoute } from '../../src/routes/passwordReset.route';

jest.mock('../../src/db/pool', () => ({ withConnection: jest.fn() }));
jest.mock('../../src/middleware/authenticate', () => ({ __esModule: true, default: jest.fn() }));

interface RouteLayer {
  route: { path: string; methods: Record<string, boolean>; stack: { handle: unknown }[] };
}

describe('PasswordResetRoute', () => {
  const layers = (new PasswordResetRoute().router as unknown as { stack: RouteLayer[] }).stack.filter((l) => l.route);
  const byPath = (path: string) => layers.find((l) => l.route.path === path)!;

  it('exposes exactly the four password endpoints, all POST', () => {
    expect(layers.map((l) => `${Object.keys(l.route.methods)[0].toUpperCase()} ${l.route.path}`).sort()).toEqual([
      'POST /change-password',
      'POST /forgot-password',
      'POST /reset-password',
      'POST /verify-reset-code',
    ]);
  });

  it('keeps the three reset steps public: validation, then controller', () => {
    for (const path of ['/forgot-password', '/verify-reset-code', '/reset-password']) {
      const { stack } = byPath(path).route;
      expect(stack).toHaveLength(2);
      expect(stack.some((s) => s.handle === authenticate)).toBe(false);
    }
  });

  it('protects change-password: authenticate, validation, controller', () => {
    const { stack } = byPath('/change-password').route;
    expect(stack).toHaveLength(3);
    expect(stack[0].handle).toBe(authenticate);
  });
});
