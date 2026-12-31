import app from './app.js'
import { connectDatabase } from './config/database.js'
import { env } from './config/env.js'
try { await connectDatabase(); app.listen(env.port, () => console.info(`API listening at http://localhost:${env.port}`)) } catch (error) { console.error('MongoDB connection failed; API did not start.', error.message); process.exitCode = 1 }
