import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
export function authenticate(req, res, next) {
  const header = req.get('authorization')
  const bearer = header?.startsWith('Bearer ') ? header.slice(7).trim() : null
  const token = bearer || req.cookies?.[env.jwtCookieName]
  if (!token) return res.status(401).json({ success: false, error: { code: 'AUTH_REQUIRED', message: 'Authentication is required.' } })
  try {
    const payload = jwt.verify(token, env.jwtSecret, { issuer: 'focusflow-api', audience: 'focusflow-web' })
    if (!payload.sub) throw new Error('Token subject is missing.')
    req.auth = { userId: payload.sub, email: payload.email }
    return next()
  } catch (error) {
    const expired = error.name === 'TokenExpiredError'
    return res.status(401).json({ success: false, error: { code: expired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN', message: expired ? 'Your session has expired. Please sign in again.' : 'Authentication token is invalid.' } })
  }
}
