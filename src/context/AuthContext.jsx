import { createContext, useContext, useEffect, useState } from 'react'
import apiClient from '../services/apiClient.js'
const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const handleUnauthorized = () => setUser(null)
    window.addEventListener('focusflow:unauthorized', handleUnauthorized)
    apiClient.get('/auth/me').then(({ data }) => setUser(data.data.user)).catch(() => setUser(null)).finally(() => setLoading(false))
    return () => window.removeEventListener('focusflow:unauthorized', handleUnauthorized)
  }, [])
  const login = async (credentials) => { const { data } = await apiClient.post('/auth/login', credentials); setUser(data.data.user); return data.data.user }
  const register = async (details) => { const { data } = await apiClient.post('/auth/register', details); setUser(data.data.user); return data.data.user }
  const logout = async () => { try { await apiClient.post('/auth/logout') } finally { setUser(null) } }
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>
}
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error('useAuth must be used inside AuthProvider.'); return value }
