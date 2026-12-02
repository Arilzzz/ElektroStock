import api from './api'
import { getCache, setCache } from '@/utils/cache'

const CACHE_TTL = 5 * 60 // 5 menit untuk dashboard

export const getDashboard = async () => {
  const cacheKey = 'dashboard'
  const cached = getCache(cacheKey)
  if (cached) return { data: { data: cached } }
  const res = await api.get('/dashboard')
  setCache(cacheKey, res.data.data, CACHE_TTL)
  return res
}
