import dotenv from 'dotenv'
dotenv.config()
const port = Number.parseInt(process.env.PORT || '5000', 10)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535.')
const jwtSecret = process.env.JWT_SECRET
if (!jwtSecret || Buffer.byteLength(jwtSecret, 'utf8') < 32) throw new Error('JWT_SECRET must be set to at least 32 bytes.')
const clientOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((origin) => origin.trim()).filter(Boolean)
const aiProvider = (process.env.AI_PROVIDER || (process.env.GEMINI_API_KEY ? 'gemini' : 'mock')).toLowerCase()
if (!['gemini', 'mock'].includes(aiProvider)) throw new Error('AI_PROVIDER must be gemini or mock.')
const aiTimeoutMs = Number.parseInt(process.env.AI_TIMEOUT_MS || '20000', 10)
if (!Number.isInteger(aiTimeoutMs) || aiTimeoutMs < 1000 || aiTimeoutMs > 120000) throw new Error('AI_TIMEOUT_MS must be an integer between 1000 and 120000.')
export const env = Object.freeze({ nodeEnv: process.env.NODE_ENV || 'development', port, mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/focusflow', clientOrigins, jwtSecret, jwtExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m', jwtCookieName: 'focusflow_access', jwtCookieMaxAgeMs: 15 * 60 * 1000, aiProvider, geminiApiKey: process.env.GEMINI_API_KEY || '', geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash', aiTimeoutMs })
