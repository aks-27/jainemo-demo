/**
 * Correlation ID Middleware
 * Injects a unique X-Request-ID into every request for distributed tracing.
 * Allows errors to be matched across logs, client, and server.
 */

const { randomUUID } = require('crypto');

const correlationId = (req, res, next) => {
  // Honour incoming correlation ID from upstream (load balancer / API gateway)
  const incoming = req.headers['x-request-id'] || req.headers['x-correlation-id'];
  req.correlationId = incoming || randomUUID();

  // Echo it back on every response so clients can correlate errors
  res.setHeader('X-Request-ID', req.correlationId);

  next();
};

module.exports = correlationId;
