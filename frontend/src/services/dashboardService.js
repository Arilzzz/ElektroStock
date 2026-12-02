import api from './api'
import { fetchWithCache } from '@/utils/cache'

const CACHE_TTL = 5 * 60 // 5 menit untuk dashboard

export const getDashboard = async (force = false) => {
  const data = await fetchWithCache(
    'dashboard',
    CACHE_TTL,
    async () => {
      const res = await api.get('/dashboard')
      return res.data.data
    },
    { force }
  )
  return { data: { data } }
}
