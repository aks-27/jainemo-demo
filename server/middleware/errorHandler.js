/**
 * Centralised Error Handler
 * - Maps Mongoose / JWT / timeout / circuit-breaker errors to HTTP codes
 * - Attaches correlation ID to every error response for tracing
 * - Hides internal stack traces in production
 */

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let code = err.code || 'INTERNAL_ERROR';

  // ─── Mongoose: invalid ObjectId ──────────────────────────────────────────
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
    code = 'INVALID_ID';
  }

  // ─── Mongoose: duplicate key ──────────────────────────────────────────────
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    code = 'DUPLICATE_KEY';
  }

  // ─── Mongoose: validation error ───────────────────────────────────────────
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
    code = 'VALIDATION_ERROR';
  }

  // ─── JWT errors ───────────────────────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
    code = 'INVALID_TOKEN';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
    code = 'TOKEN_EXPIRED';
  }

  // ─── Request timeout (set by requestTimeout middleware) ───────────────────
  if (code === 'REQUEST_TIMEOUT') {
    statusCode = 503;
  }

  // ─── Circuit breaker open ─────────────────────────────────────────────────
  if (code === 'CIRCUIT_OPEN') {
    statusCode = 503;
    message = 'Service temporarily unavailable. Please try again shortly.';
  }

  // ─── Network / connection errors ──────────────────────────────────────────
  if (err.code === 'ECONNRESET' || err.code === 'ECONNREFUSED') {
    statusCode = 503;
    message = 'Database connection lost. Please retry.';
    code = 'DB_CONNECTION_ERROR';
  }

  // ─── Log server errors (5xx) ──────────────────────────────────────────────
  if (statusCode >= 500) {
    console.error(`[Error] ${code} | correlationId=${req.correlationId} | ${err.stack || err.message}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    code,
    correlationId: req.correlationId || null,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
