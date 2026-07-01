const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/token');
const { ROLES, STATUS } = require('../utils/constants');

const UserModel = require('../models/userModel');
const EmployeeModel = require('../models/employeeModel');
const ActivityLogModel = require('../models/activityLogModel');

/** Build the JWT payload + a safe user object for the client. */
async function buildAuthPayload(user) {
  const payload = { sub: user.id, role: user.role_name, orgId: user.organization_id };

  // For employees, attach the linked employee record id.
  if (user.role_name === ROLES.EMPLOYEE) {
    const emp = await EmployeeModel.findByUserId(user.id);
    payload.employeeId = emp ? emp.id : null;
  }

  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role_name,
      organizationId: user.organization_id,
      employeeId: payload.employeeId ?? null,
    },
  };
}

/** POST /api/auth/login */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await UserModel.findByEmailWithRole(email);
  if (!user) throw ApiError.unauthorized('Invalid email or password');
  if (user.status !== STATUS.ACTIVE) throw ApiError.forbidden('Your account is inactive');

  const match = await bcrypt.compare(password, user.password);
  if (!match) throw ApiError.unauthorized('Invalid email or password');

  const authData = await buildAuthPayload(user);

  await ActivityLogModel.record({
    userId: user.id,
    organizationId: user.organization_id,
    action: 'LOGIN',
    detail: `${user.email} logged in`,
  });

  return sendSuccess(res, { message: 'Login successful', data: authData });
});

/** POST /api/auth/refresh  { refreshToken } */
const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw ApiError.badRequest('Refresh token is required');

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await UserModel.findByIdWithRole(decoded.sub);
  if (!user || user.status !== STATUS.ACTIVE) throw ApiError.unauthorized('User no longer active');

  const authData = await buildAuthPayload(user);
  return sendSuccess(res, { message: 'Token refreshed', data: authData });
});

/** GET /api/auth/me */
const me = asyncHandler(async (req, res) => {
  const user = await UserModel.findByIdWithRole(req.user.id);
  if (!user) throw ApiError.notFound('User not found');

  let employee = null;
  if (user.role_name === ROLES.EMPLOYEE) {
    employee = await EmployeeModel.findByUserId(user.id);
  }

  return sendSuccess(res, {
    message: 'Current user',
    data: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role_name,
      organizationId: user.organization_id,
      employee,
    },
  });
});

/**
 * POST /api/auth/forgot-password  { email }
 * For a real deployment this token would be emailed. Here we return it in the
 * response (dev convenience) so the flow is fully testable without SMTP.
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await UserModel.findByEmailWithRole(email);

  // Always respond success to avoid leaking which emails exist.
  if (!user) {
    return sendSuccess(res, { message: 'If the email exists, a reset link has been sent' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
  await UserModel.setResetToken(user.id, token, expires);

  return sendSuccess(res, {
    message: 'Password reset token generated',
    data: { resetToken: token, expiresAt: expires }, // dev only
  });
});

/** POST /api/auth/reset-password  { token, password } */
const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const user = await UserModel.findByResetToken(token);
  if (!user) throw ApiError.badRequest('Invalid or expired reset token');

  const hashed = await bcrypt.hash(password, 10);
  await UserModel.updatePassword(user.id, hashed);

  return sendSuccess(res, { message: 'Password reset successful' });
});

/** POST /api/auth/change-password  (authenticated)  { currentPassword, newPassword } */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await UserModel.findById(req.user.id);
  if (!user) throw ApiError.notFound('User not found');

  const match = await bcrypt.compare(currentPassword, user.password);
  if (!match) throw ApiError.badRequest('Current password is incorrect');

  const hashed = await bcrypt.hash(newPassword, 10);
  await UserModel.updatePassword(user.id, hashed);

  return sendSuccess(res, { message: 'Password changed successfully' });
});

module.exports = { login, refresh, me, forgotPassword, resetPassword, changePassword };
