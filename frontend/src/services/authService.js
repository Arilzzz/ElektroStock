import api from './api'
import { clearAllCache, clearCache, fetchWithCache, setCache } from '@/utils/cache'

const CACHE_TTL = 10 * 60 // 10 menit

export const login = (credentials) => {
  clearAllCache()
  return api.post('/login', credentials)
}

export const logout = () => {
  clearAllCache()
  return api.post('/logout')
}

export const getMe = async (force = false) => {
  const data = await fetchWithCache(
    'me',
    CACHE_TTL,
    async () => {
      const res = await api.get('/me')
      return res.data.data || res.data
    },
    { force }
  )
  return { data: { data } }
}

export const updateProfile = async (data) => {
  const isFormData = data instanceof FormData
  const res = await api.post('/profile', data, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  })
  if (res.data?.data) {
    setCache('me', res.data.data, CACHE_TTL)
  } else {
    clearCache('me')
  }
  return res
}

export const updatePassword = (data) => {
  return api.put('/profile/password', data)
}
