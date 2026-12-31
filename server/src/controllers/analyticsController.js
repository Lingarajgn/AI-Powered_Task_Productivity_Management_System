import { getUserAnalytics } from '../services/analyticsService.js'
export async function getAnalytics(req, res, next) {
  try {
    const analytics = await getUserAnalytics(req.auth.userId)
    return res.status(200).json({ success: true, data: analytics })
  } catch (error) { return next(error) }
}
