import express from 'express';
import { locationRouter } from './routes/location.js';
import { nearbyRouter } from './routes/nearby.js';
import { healthRouter } from './routes/health.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

// Builds and returns the configured Express application.
export function createApp() {
  const app = express();

  app.use(express.json());

  app.use(locationRouter);
  app.use(nearbyRouter);
  app.use(healthRouter);

  // Reject malformed JSON bodies with a clean 400 before the generic handler.
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
    return next(err);
  });

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
