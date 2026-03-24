/**
 * Circuit Breaker
 *
 * CLOSED  — normal, requests pass through
 * OPEN    — failing fast after threshold breached; no DB hit
 * HALF_OPEN — one probe request allowed after cooldown; success → CLOSED, failure → OPEN
 */

const STATES = { CLOSED: 'CLOSED', OPEN: 'OPEN', HALF_OPEN: 'HALF_OPEN' };

class CircuitBreaker {
  constructor(options = {}) {
    this.state = STATES.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = null;

    this.failureThreshold = options.failureThreshold ?? (parseInt(process.env.CB_FAILURE_THRESHOLD) || 5);
    this.successThreshold = options.successThreshold ?? (parseInt(process.env.CB_SUCCESS_THRESHOLD) || 2);
    this.cooldownMs = options.cooldownMs ?? (parseInt(process.env.CB_TIMEOUT_MS) || 30000);
  }

  get isOpen() {
    if (this.state !== STATES.OPEN) return false;
    // Cooldown expired — move to probe state
    if (Date.now() - this.lastFailureTime >= this.cooldownMs) {
      this.state = STATES.HALF_OPEN;
      console.warn('[CircuitBreaker] HALF_OPEN — sending probe');
      return false;
    }
    return true;
  }

  async execute(fn) {
    if (this.isOpen) {
      const err = new Error('Service temporarily unavailable');
      err.statusCode = 503;
      err.code = 'CIRCUIT_OPEN';
      throw err;
    }

    try {
      const result = await fn();
      this._onSuccess();
      return result;
    } catch (err) {
      // Client errors (4xx) are not circuit failures
      if (err.statusCode && err.statusCode < 500) throw err;
      this._onFailure(err);
      throw err;
    }
  }

  _onSuccess() {
    this.failureCount = 0;
    if (this.state === STATES.HALF_OPEN) {
      this.successCount += 1;
      if (this.successCount >= this.successThreshold) {
        this.state = STATES.CLOSED;
        this.successCount = 0;
        console.info('[CircuitBreaker] CLOSED — circuit restored');
      }
    }
  }

  _onFailure(err) {
    this.failureCount += 1;
    this.successCount = 0;
    this.lastFailureTime = Date.now();

    console.error(`[CircuitBreaker] Failure ${this.failureCount}/${this.failureThreshold}: ${err.message}`);

    if (this.failureCount >= this.failureThreshold || this.state === STATES.HALF_OPEN) {
      this.state = STATES.OPEN;
      console.error(`[CircuitBreaker] OPEN — cooling down for ${this.cooldownMs}ms`);
    }
  }

  status() {
    return {
      state: this.state,
      failureCount: this.failureCount,
      failureThreshold: this.failureThreshold,
      cooldownMs: this.cooldownMs,
      lastFailureTime: this.lastFailureTime ? new Date(this.lastFailureTime).toISOString() : null,
    };
  }
}

const dbBreaker = new CircuitBreaker();

const circuitBreakerMiddleware = (req, _res, next) => {
  req.withBreaker = (fn) => dbBreaker.execute(fn);
  next();
};

const getBreakerStatus = () => dbBreaker.status();

module.exports = { circuitBreakerMiddleware, getBreakerStatus, dbBreaker };
