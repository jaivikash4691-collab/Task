export class AppError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'NotFound',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const payload = {
    error: statusCode >= 500 ? 'InternalServerError' : err.name || 'RequestError',
    message:
      statusCode >= 500 && process.env.NODE_ENV === 'production'
        ? 'An unexpected server error occurred.'
        : err.message || 'An unexpected error occurred.',
  };

  if (err.details) {
    payload.details = err.details;
  }

  if (statusCode >= 500) {
    console.error('[ServerError]', err);
  }

  res.status(statusCode).json(payload);
}
