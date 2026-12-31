import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
export function createAccessToken(user) { return jwt.sign({ sub: user.id, email: user.email }, env.jwtSecret, { expiresIn: env.jwtExpiresIn, issuer: 'focusflow-api', audience: 'focusflow-web' }) }
export function publicUser(user) { return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt } }
