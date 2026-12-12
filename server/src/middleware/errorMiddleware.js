
// Catches any routes that don't match an existing route handler
export function notFoundHandler(_req, res) {
  res.status(404).json({ message: 'Route not found.' });
}

// Fallback error handler that catches all errors, logs them, and returns a generic message to the client.

export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || 500;

  if (statusCode >= 500) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error.' });
    return;
  }

  res.status(statusCode).json({ message: err.message });
}
