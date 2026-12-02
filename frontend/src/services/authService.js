import api from './api'
import { clearAllCache } from '@/utils/cache'

export const login = (credentials) => {
  return api.post('/login', credentials)
}

export const logout = () => {
  clearAllCache()
  return api.post('/logout')
}

export const getMe = () => {
  return api.get('/me')
}

export const updateProfile = (data) => {
  const isFormData = data instanceof FormData
  return api.post('/profile', data, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  })
}

export const updatePassword = (data) => {
  return api.put('/profile/password', data)
}
