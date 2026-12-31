import mongoose from 'mongoose'
export function getHealthSnapshot() { const connected = mongoose.connection.readyState === 1; return { status: connected ? 'ok' : 'unavailable', database: connected ? 'connected' : 'disconnected', timestamp: new Date().toISOString() } }
