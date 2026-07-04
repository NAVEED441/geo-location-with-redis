import { Router } from 'express';
import { isRedisHealthy } from '../redis.js';

export const healthRouter = Router();

// GET /health — reports Redis connectivity via PING.
healthRouter.get('/health', async (req, res) => {
  const healthy = await isRedisHealthy();
  if (healthy) {
    return res.status(200).json({ redis: 'connected' });
  }
  return res.status(503).json({ redis: 'disconnected' });
});
