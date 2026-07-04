import { createApp } from './app.js';
import { config } from './config.js';
import { redis } from './redis.js';

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`[app] listening on port ${config.port}`);
});

// Graceful shutdown: close the HTTP server and the Redis connection.
async function shutdown(signal) {
  console.log(`[app] received ${signal}, shutting down...`);
  server.close(() => console.log('[app] http server closed'));
  try {
    await redis.quit();
    console.log('[redis] connection closed');
  } catch {
    // ignore errors during shutdown
  }
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
