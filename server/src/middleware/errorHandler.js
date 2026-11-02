export function errorHandler(err, req, res, _next) {
  console.error('[error]', err.message, err.stack?.split('\n')[1])

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message)
    return res.status(400).json({ error: 'Validation failed', details: messages })
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field'
    return res.status(409).json({ error: `A record with that ${field} already exists.` })
  }

  // Mongoose cast error (bad ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid ID format' })
  }

  // JWT errors (shouldn't reach here but safety net)
  if (['JsonWebTokenError', 'TokenExpiredError'].includes(err.name)) {
    return res.status(401).json({ error: err.message })
  }

  const status = err.status || err.statusCode || 500
  const message = status < 500 ? err.message : 'Internal server error'

  res.status(status).json({ error: message })
}

/** Create a standard HTTP error */
export function createError(message, status = 400) {
  const err = new Error(message)
  err.status = status
  return err
}
