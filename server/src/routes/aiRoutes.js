import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { authenticate } from '../middleware/authenticate.js'
import { breakdownTask, generateDescription, planDay, suggestPriority } from '../controllers/aiController.js'

const router = Router()
router.use(authenticate)
const aiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many AI requests. Try again later.' } } })
router.use(aiLimiter)
router.post('/description', generateDescription)
router.post('/breakdown', breakdownTask)
router.post('/priority', suggestPriority)
router.post('/daily-plan', planDay)
export default router
