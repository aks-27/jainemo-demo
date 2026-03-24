const mongoose = require('mongoose');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const connectDB = async () => {
  const MAX_ATTEMPTS = 6;
  const BASE_DELAY_MS = 1000;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const conn = await mongoose.connect(process.env.MONGO_URI, {
        maxPoolSize: 10,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        connectTimeoutMS: 10000,
        heartbeatFrequencyMS: 10000,
        directConnection: true,
      });

      console.log(`[DB] Connected to ${conn.connection.host}`);

      mongoose.connection.on('error', (err) => console.error(`[DB] ${err.message}`));
      mongoose.connection.on('disconnected', () => console.warn('[DB] Disconnected — Mongoose will reconnect'));
      mongoose.connection.on('reconnected', () => console.info('[DB] Reconnected'));

      return;
    } catch (err) {
      if (attempt === MAX_ATTEMPTS) {
        console.error(`[DB] All ${MAX_ATTEMPTS} attempts failed. Exiting.`);
        process.exit(1);
      }

      // Exponential backoff with jitter: base * 2^(attempt-1) ± 0-500ms, capped at 30s
      const delay = Math.min(BASE_DELAY_MS * 2 ** (attempt - 1), 30000) + Math.floor(Math.random() * 500);
      console.warn(`[DB] Connection failed (attempt ${attempt}/${MAX_ATTEMPTS}): ${err.message}. Retrying in ${delay}ms`);
      await sleep(delay);
    }
  }
};

const disconnectDB = async () => {
  await mongoose.connection.close();
  console.info('[DB] Connection pool closed');
};

module.exports = { connectDB, disconnectDB };
