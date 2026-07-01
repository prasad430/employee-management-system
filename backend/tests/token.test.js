/**
 * Unit tests for the JWT helpers and RBAC middleware.
 * These run without a database connection.
 */
process.env.JWT_ACCESS_SECRET = 'test_access_secret';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret';

const { signAccessToken, verifyAccessToken } = require('../src/utils/token');
const { authorize } = require('../src/middleware/rbac');
const { ROLES } = require('../src/utils/constants');

describe('JWT token helpers', () => {
  it('signs and verifies an access token round-trip', () => {
    const token = signAccessToken({ sub: 1, role: ROLES.SUPER_ADMIN, orgId: null });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe(1);
    expect(decoded.role).toBe(ROLES.SUPER_ADMIN);
  });

  it('rejects a tampered token', () => {
    const token = signAccessToken({ sub: 1, role: ROLES.EMPLOYEE });
    expect(() => verifyAccessToken(`${token}tampered`)).toThrow();
  });
});

describe('authorize() middleware', () => {
  const mockRes = {};
  function run(userRole, allowed) {
    return new Promise((resolve) => {
      const req = { user: { role: userRole } };
      authorize(...allowed)(req, mockRes, (err) => resolve(err));
    });
  }

  it('allows a permitted role', async () => {
    const err = await run(ROLES.ORG_ADMIN, [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN]);
    expect(err).toBeUndefined();
  });

  it('blocks a forbidden role with 403', async () => {
    const err = await run(ROLES.EMPLOYEE, [ROLES.SUPER_ADMIN]);
    expect(err).toBeDefined();
    expect(err.statusCode).toBe(403);
  });
});
