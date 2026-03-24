require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const path = require('path');

const { connectDB, disconnectDB } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const correlationId = require('./middleware/correlationId');
const requestTimeout = require('./middleware/requestTimeout');
const { circuitBreakerMiddleware, getBreakerStatus } = require('./middleware/circuitBreaker');

const app = express();

connectDB();

app.use(helmet());
app.use(correlationId);
app.use(requestTimeout(30000));

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
    exposedHeaders: ['X-Request-ID'],
  })
);

// Real IP key for rate limiting — works correctly behind AWS ALB / nginx
const ipKey = (req) => req.headers['x-forwarded-for']?.split(',')[0].trim() || req.ip;

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: ipKey,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyGenerator: ipKey,
  message: { success: false, message: 'Too many auth attempts, please try again later.' },
});

const progressLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  keyGenerator: ipKey,
  message: { success: false, message: 'Too many progress updates. Slow down.' },
});

app.use('/api', limiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/refresh', authLimiter);
app.use('/api/progress', progressLimiter);

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

app.use(circuitBreakerMiddleware);

app.get('/api/health', async (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  let pingMs = null;

  if (ready) {
    try {
      const t = Date.now();
      await mongoose.connection.db.admin().ping();
      pingMs = Date.now() - t;
    } catch {
      // ping failed — treat as unhealthy
    }
  }

  const healthy = ready && pingMs !== null;

  res.status(healthy ? 200 : 503).json({
    success: healthy,
    service: 'DSA Sheet API',
    timestamp: new Date().toISOString(),
    correlationId: req.correlationId,
    db: { healthy, pingMs },
    circuitBreaker: getBreakerStatus(),
    uptime: Math.floor(process.uptime()),
    memory: {
      heapUsedMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      heapTotalMB: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
    },
  });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/topics', require('./routes/topics'));
app.use('/api/progress', require('./routes/progress'));

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `${req.method} ${req.originalUrl} not found`,
    correlationId: req.correlationId,
  });
});

app.use(errorHandler);

const _dirName = path.resolve();
app.use(express.static(path.join(_dirName, '../client/dist')))
app.get('*', (_, res) => {
  res.sendFile(path.resolve(_dirName, "client", "dist", "index.html"));
})

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`[Server] ${process.env.NODE_ENV} mode on port ${PORT}`);
});

// Graceful shutdown — drain in-flight requests, then close DB pool
let shuttingDown = false;

const shutdown = async (signal, code = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[Server] ${signal} — shutting down`);

  server.close(async () => {
    try {
      await disconnectDB();
    } catch (err) {
      console.error('[Server] DB close error:', err.message);
    }
    process.exit(code);
  });

  // Hard kill if requests don't drain within 30s
  setTimeout(() => process.exit(code || 1), 30000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (err) => {
  console.error('[Server] Unhandled rejection:', err?.message || err);
  shutdown('unhandledRejection', 1);
});
process.on('uncaughtException', (err) => {
  console.error('[Server] Uncaught exception:', err.message);
  shutdown('uncaughtException', 1);
});
