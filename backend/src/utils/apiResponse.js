/**
 * Consistent success envelope for all endpoints:
 *   { success: true, message, data, meta? }
 */
function sendSuccess(res, { statusCode = 200, message = 'Success', data = null, meta = undefined }) {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
}

module.exports = { sendSuccess };
