// Centralised configuration sourced from environment variables.
export const config = {
  port: parseInt(process.env.PORT ?? '3000', 10),
  redisUrl: process.env.REDIS_URL ?? 'redis://redis:6379',
  // Redis sorted-set key that holds all device geo positions.
  geoKey: 'device_locations',
  // Default nearby-search radius in metres when none is supplied.
  defaultRadiusMeters: 1000,
};
