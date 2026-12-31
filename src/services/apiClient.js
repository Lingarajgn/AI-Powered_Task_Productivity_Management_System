import axios from 'axios'
const apiClient = axios.create({ baseURL: (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, ''), withCredentials: true, timeout: 20000, headers: { 'Content-Type': 'application/json' } })
export function getApiErrorMessage(error, fallback = 'The request could not be completed.') {
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Please try again.'
  if (!error?.response) return fallback
  return error.response.data?.error?.message || error.message || fallback
}
apiClient.interceptors.response.use((response) => response, (error) => {
  const url = error.config?.url || ''
  if (error.response?.status === 401 && !/^\/?auth\/(login|register)(?:\?|$)/.test(url)) {
    window.dispatchEvent(new Event('focusflow:unauthorized'))
  }
  return Promise.reject(error)
})
export default apiClient
