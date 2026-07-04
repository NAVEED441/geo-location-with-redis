// Small validation helpers shared across routes.

// Returns a finite number, or null if the value cannot be parsed as one.
export function toNumber(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

// Validates a latitude/longitude pair. Returns { lat, lon } on success
// or throws an Error with a descriptive message on failure.
export function parseCoordinates(rawLat, rawLon) {
  const lat = toNumber(rawLat);
  const lon = toNumber(rawLon);

  if (lat === null || lon === null) {
    throw new ValidationError('latitude and longitude are required and must be numbers');
  }
  if (lat < -90 || lat > 90) {
    throw new ValidationError('latitude must be between -90 and 90');
  }
  if (lon < -180 || lon > 180) {
    throw new ValidationError('longitude must be between -180 and 180');
  }
  return { lat, lon };
}

// Error type carrying an HTTP 400 status for the global error handler.
export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.status = 400;
  }
}
