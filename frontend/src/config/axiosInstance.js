import axios from 'axios'
import { api_url } from './apiConfig'

const axiosInstance = axios.create({
  baseURL: api_url,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

axiosInstance.interceptors.request.use((config) => {
  config.withCredentials = true
  const token = localStorage.getItem('auth_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Pages where a 401 is expected (bad credentials etc.) and must NOT trigger
// a redirect — redirecting there is what caused login loops.
const PUBLIC_PATHS = ['/login', '/signup', '/forgot-password', '/reset-password', '/terms', '/']

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname
      const isAuthAttempt = /\/auth\/(login|register|forgot-password|reset-password)/.test(
        error.config?.url || '',
      )
      if (!isAuthAttempt && !PUBLIC_PATHS.includes(path)) {
        localStorage.removeItem('auth_user')
        localStorage.removeItem('auth_token')
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  },
)

export default axiosInstance
