import { User } from '../models/User.js'
import { createAccessToken, publicUser } from '../services/authService.js'
import { env } from '../config/env.js'
const cookieOptions = () => ({ httpOnly: true, secure: env.nodeEnv === 'production', sameSite: 'lax', path: '/', maxAge: env.jwtCookieMaxAgeMs })
function sendSession(res, user, status = 200) { const accessToken = createAccessToken(user); res.cookie(env.jwtCookieName, accessToken, cookieOptions()); return res.status(status).json({ success: true, data: { user: publicUser(user), accessToken } }) }
export async function register(req, res, next) {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    if (!name || !email || !password) return res.status(400).json({ success: false, error: { code: 'MISSING_FIELDS', message: 'Name, email, and password are required.' } })
    if (name.length < 2 || name.length > 80) return res.status(400).json({ success: false, error: { code: 'INVALID_NAME', message: 'Name must contain between 2 and 80 characters.' } })
    if (!email.includes('@') || !email.split('@')[1]?.includes('.') || email.length > 254) return res.status(400).json({ success: false, error: { code: 'INVALID_EMAIL', message: 'Enter a valid email address.' } })
    if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) return res.status(400).json({ success: false, error: { code: 'INVALID_PASSWORD', message: 'Password must contain at least 8 characters and no more than 72 UTF-8 bytes.' } })
    const user = await User.create({ name, email, password })
    return sendSession(res, user, 201)
  } catch (error) { return next(error) }
}
export async function login(req, res, next) {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    if (!email || !password) return res.status(400).json({ success: false, error: { code: 'MISSING_FIELDS', message: 'Email and password are required.' } })
    if (Buffer.byteLength(password, 'utf8') > 72) return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } })
    const user = await User.findOne({ email }).select('+password')
    if (!user || !(await user.comparePassword(password))) return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } })
    return sendSession(res, user)
  } catch (error) { return next(error) }
}
export async function me(req, res, next) {
  try {
    const user = await User.findById(req.auth.userId)
    if (!user) return res.status(401).json({ success: false, error: { code: 'USER_NOT_FOUND', message: 'This account is no longer available.' } })
    return res.status(200).json({ success: true, data: { user: publicUser(user) } })
  } catch (error) { return next(error) }
}
export function logout(_req, res) {
  res.clearCookie(env.jwtCookieName, { httpOnly: true, secure: env.nodeEnv === 'production', sameSite: 'lax', path: '/' })
  return res.status(200).json({ success: true, data: { message: 'You have been signed out.' } })
}
