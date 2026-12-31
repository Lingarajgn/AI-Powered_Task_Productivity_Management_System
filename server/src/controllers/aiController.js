import * as aiService from '../services/aiService.js'

function handler(action, key) {
  return async (req, res, next) => {
    try {
      const result = await action(req.auth.userId, req.body)
      return res.status(200).json({ success: true, data: { [key]: result } })
    } catch (error) { return next(error) }
  }
}
export const generateDescription = handler((_userId, body) => aiService.generateDescription(body), 'suggestion')
export const breakdownTask = handler((_userId, body) => aiService.breakdownTask(body), 'suggestion')
export const suggestPriority = handler((_userId, body) => aiService.suggestPriority(body), 'suggestion')
export const planDay = handler((userId) => aiService.planDay(userId), 'plan')
