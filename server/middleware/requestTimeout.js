/**
 * Request Timeout Middleware
 * Aborts requests that exceed the configured timeout.
 * Prevents slow DB queries or downstream calls from hanging the server.
 */

const requestTimeout = (timeoutMs = 30000) => {
  return (req, res, next) => {
    const timeout = setTimeout(() => {
      if (!res.headersSent) {
        res.status(503).json({
          success: false,
          message: 'Request timeout — server took too long to respond',
          code: 'REQUEST_TIMEOUT',
          correlationId: req.correlationId,
        });
      }
    }, timeoutMs);

    // Clear timeout once response is sent (success or error)
    res.on('finish', () => clearTimeout(timeout));
    res.on('close', () => clearTimeout(timeout));

    next();
  };
};

module.exports = requestTimeout;
