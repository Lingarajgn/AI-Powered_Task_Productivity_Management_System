import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import authRoutes from './routes/authRoutes.js'
import analyticsRoutes from './routes/analyticsRoutes.js'
import aiRoutes from './routes/aiRoutes.js'
import healthRoutes from './routes/healthRoutes.js'
import taskRoutes from './routes/taskRoutes.js'
const app = express()
app.disable('x-powered-by')
app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.clientOrigins.includes(origin)) return callback(null, true)
    return callback(null, false)
  },
  credentials: true,
}))
app.use(express.json({ limit: '100kb' }))
app.use(cookieParser())
app.get('/', (_req, res) => res.json({ success: true, data: { name: 'FocusFlow API', health: '/api/v1/health' } }))
app.use('/api/auth', authRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/v1/health', healthRoutes)
app.use(notFound)
app.use(errorHandler)
export default app
