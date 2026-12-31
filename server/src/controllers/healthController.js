import { getHealthSnapshot } from '../services/healthService.js'
export function getHealth(_req, res) { const health = getHealthSnapshot(); return res.status(health.status === 'ok' ? 200 : 503).json({ success: health.status === 'ok', data: health }) }
