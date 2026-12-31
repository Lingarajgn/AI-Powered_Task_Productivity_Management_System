export function errorHandler(error, _req, res, _next) {
  let status = error.statusCode || error.status || 500
  let message = error.message || 'Unexpected server error.'
  let code = error.code && typeof error.code === 'string' ? error.code : null
  let details
  if (error.name === 'ValidationError') { status = 400; code = 'VALIDATION_ERROR'; message = 'Request validation failed.'; details = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message })) }
  else if (error.name === 'CastError') { status = 400; code = 'INVALID_VALUE'; message = `Invalid value for ${error.path}.` }
  else if (error.code === 11000) { status = 409; code = 'DUPLICATE_RESOURCE'; message = error.keyPattern?.email ? 'An account with this email already exists.' : 'A record with these values already exists.' }
  else if (error instanceof SyntaxError && 'body' in error) { status = 400; code = 'INVALID_JSON'; message = 'Request body contains invalid JSON.' }
  if (status >= 500) { console.error(error); code = 'INTERNAL_ERROR'; message = 'Unexpected server error.' }
  if (!code) code = status === 400 ? 'BAD_REQUEST' : status === 401 ? 'UNAUTHORIZED' : status === 403 ? 'FORBIDDEN' : status === 404 ? 'NOT_FOUND' : status === 409 ? 'CONFLICT' : status === 429 ? 'RATE_LIMITED' : status === 502 ? 'UPSTREAM_ERROR' : status === 503 ? 'SERVICE_UNAVAILABLE' : status === 504 ? 'UPSTREAM_TIMEOUT' : 'REQUEST_FAILED'
  return res.status(status).json({ success: false, error: { code, message, ...(details ? { details } : {}) } })
}
