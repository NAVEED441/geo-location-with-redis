import { Router } from 'express';
import { redis } from '../redis.js';
import { config } from '../config.js';
import { parseCoordinates, toNumber } from '../validation.js';

export const nearbyRouter = Router();

// GET /nearby?latitude=..&longitude=..&radius=..
// Returns devices within `radius` metres of the point, with distances.
nearbyRouter.get('/nearby', async (req, res, next) => {
  try {
    const { latitude, longitude, radius } = req.query;
    const { lat, lon } = parseCoordinates(latitude, longitude);

    let radiusMeters = config.defaultRadiusMeters;
    if (radius !== undefined && radius !== '') {
      const parsed = toNumber(radius);
      if (parsed === null || parsed <= 0) {
        return res.status(400).json({ error: 'radius must be a positive number (metres)' });
      }
      radiusMeters = parsed;
    }

    // GEOSEARCH key FROMLONLAT lon lat BYRADIUS r m ASC WITHDIST
    // WITHDIST returns [member, distance] pairs; ASC sorts nearest-first.
    const results = await redis.geosearch(
      config.geoKey,
      'FROMLONLAT',
      lon,
      lat,
      'BYRADIUS',
      radiusMeters,
      'm',
      'ASC',
      'WITHDIST'
    );

    const devices = results.map(([deviceId, distance]) => ({
      device_id: deviceId,
      distance_meters: Math.round(parseFloat(distance) * 100) / 100,
    }));

    return res.status(200).json(devices);
  } catch (err) {
    return next(err);
  }
});
