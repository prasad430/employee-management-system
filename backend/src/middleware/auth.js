const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/token');

/**
 * Authenticates the request using the Bearer access token.
 * On success attaches `req.user = { id, role, organizationId, employeeId }`.
 */
function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(ApiError.unauthorized('Authentication token missing'));
  }

  try {
    const decoded = verifyAccessToken(token);
    req.user = {
      id: decoded.sub,
      role: decoded.role,
      organizationId: decoded.orgId ?? null,
      employeeId: decoded.employeeId ?? null,
    };
    return next();
  } catch (err) {
    const msg = err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid access token';
    return next(ApiError.unauthorized(msg));
  }
}

module.exports = { authenticate };
