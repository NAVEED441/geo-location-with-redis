import Redis from 'ioredis';
import { config } from './config.js';

// Single shared, async ioredis client for the whole app.
// lazyConnect keeps startup from crashing if Redis is briefly unavailable;
// ioredis will retry connecting in the background.
export const redis = new Redis(config.redisUrl, {
  lazyConnect: false,
  maxRetriesPerRequest: 2,
  retryStrategy(times) {
    // Exponential-ish backoff capped at 2s between reconnect attempts.
    return Math.min(times * 200, 2000);
  },
});

redis.on('error', (err) => {
  // Log but don't crash — the /health endpoint reflects real connectivity.
  console.error('[redis] connection error:', err.message);
});

redis.on('connect', () => {
  console.log('[redis] connected');
});

export async function isRedisHealthy() {
  try {
    const pong = await redis.ping();
    return pong === 'PONG';
  } catch {
    return false;
  }
}
