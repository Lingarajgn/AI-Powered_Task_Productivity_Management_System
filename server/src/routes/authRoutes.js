import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { login, logout, me, register } from '../controllers/authController.js'
import { authenticate } from '../middleware/authenticate.js'
const router = Router()
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Try again later.' } } })
router.post('/register', limiter, register)
router.post('/login', limiter, login)
router.get('/me', authenticate, me)
router.post('/logout', logout)
export default router
