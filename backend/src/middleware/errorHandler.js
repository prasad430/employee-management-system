const multer = require('multer');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

/** 404 handler for unknown routes. */
function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/** Central error handler — the single place that formats error responses. */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let error = err;

  // Normalize known third-party errors into ApiError.
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Image exceeds the 2MB size limit' : err.message;
    error = ApiError.badRequest(msg);
  } else if (err && err.code === 'ER_DUP_ENTRY') {
    error = ApiError.conflict('A record with these details already exists');
  } else if (!(err instanceof ApiError)) {
    error = new ApiError(500, err.message || 'Internal server error');
  }

  const payload = {
    success: false,
    message: error.message,
  };
  if (error.errors) payload.errors = error.errors;
  if (env.nodeEnv !== 'production' && error.statusCode >= 500) {
    payload.stack = err.stack;
  }

  return res.status(error.statusCode || 500).json(payload);
}

module.exports = { notFound, errorHandler };
