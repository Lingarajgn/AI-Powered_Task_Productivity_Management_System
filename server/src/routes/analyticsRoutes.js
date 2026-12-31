import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { getAnalytics } from '../controllers/analyticsController.js'
const router = Router()
router.get('/', authenticate, getAnalytics)
export default router
