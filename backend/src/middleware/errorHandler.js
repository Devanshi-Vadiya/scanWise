const { sanitizeMongoError } = require('../config/db');

function errorHandler(err, _req, res, _next) {
  if (err && err.code === 11000) {
    return res
      .status(409)
      .json({ error: 'An account with this email already exists.' });
  }

  if (err && err.name === 'ValidationError') {
    const firstError = Object.values(err.errors)[0];
    return res.status(400).json({
      error: firstError ? firstError.message : 'Invalid request data.',
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  if (
    err &&
    (err.name === 'MongooseServerSelectionError' ||
      err.name === 'MongoNetworkError')
  ) {
    console.error('Database connectivity error:', sanitizeMongoError(err.message));
    return res.status(503).json({
      error: 'Database service temporarily unavailable.',
    });
  }

  console.error(
    'Unhandled backend error:',
    sanitizeMongoError(err?.message || String(err))
  );
  const status = err.statusCode || 500;
  res.status(status).json({
    error: status === 500 ? 'Internal server error.' : err.message,
  });
}

module.exports = { errorHandler };
