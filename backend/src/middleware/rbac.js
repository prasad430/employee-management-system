const ApiError = require('../utils/ApiError');

/**
 * Restricts a route to one or more roles.
 * Usage: router.get('/', authorize(ROLES.SUPER_ADMIN), handler)
 */
function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden('You do not have permission to perform this action'));
    }
    return next();
  };
}

module.exports = { authorize };
