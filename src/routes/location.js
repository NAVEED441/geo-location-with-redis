import { Router } from 'express';
import { redis } from '../redis.js';
import { config } from '../config.js';
import { parseCoordinates } from '../validation.js';

export const locationRouter = Router();

// POST /location/:device_id
// Body: { "latitude": <number>, "longitude": <number> }
// Stores the device position in the Redis geo (sorted) set.
locationRouter.post('/location/:device_id', async (req, res, next) => {
  try {
    const { device_id: deviceId } = req.params;
    if (!deviceId || !deviceId.trim()) {
      return res.status(400).json({ error: 'device_id is required' });
    }

    const { latitude, longitude } = req.body ?? {};
    const { lat, lon } = parseCoordinates(latitude, longitude);

    // GEOADD key longitude latitude member  (note: lon comes before lat)
    await redis.geoadd(config.geoKey, lon, lat, deviceId);

    return res.status(200).json({ status: 'ok' });
  } catch (err) {
    return next(err);
  }
});
