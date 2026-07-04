// Global Express error handler. Must keep the 4-arg signature so Express
// recognises it as an error-handling middleware.
export function errorHandler(err, req, res, _next) {
  // Validation errors carry a 400 status; everything else is treated as 500.
  const status = err.status ?? 500;

  if (status >= 500) {
    console.error('[error]', err);
  }

  res.status(status).json({
    error: status >= 500 ? 'Internal server error' : err.message,
  });
}

// 404 fallback for unmatched routes.
export function notFound(req, res) {
  res.status(404).json({ error: `Not found: ${req.method} ${req.path}` });
}
