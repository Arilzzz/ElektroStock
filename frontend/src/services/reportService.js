import api from './api'
import { buildCacheKey, fetchWithCache, normalizeParams } from '@/utils/cache'

const CACHE_TTL = 10 * 60 // 10 menit

export const getStockReport = async (params = {}, force = false) => {
  const cleanParams = normalizeParams(params)
  const cacheKey = buildCacheKey('report:stock', cleanParams)
  const data = await fetchWithCache(
    cacheKey,
    CACHE_TTL,
    async () => {
      const res = await api.get('/reports/stock', { params: cleanParams })
      return res.data.data
    },
    { force }
  )
  return { data: { data } }
}

export const getTransactionReport = async (params = {}, force = false) => {
  const cleanParams = normalizeParams(params)
  const cacheKey = buildCacheKey('report:transaction', cleanParams)
  const data = await fetchWithCache(
    cacheKey,
    CACHE_TTL,
    async () => {
      const res = await api.get('/reports/transactions', { params: cleanParams })
      return res.data.data
    },
    { force }
  )
  return { data: { data } }
}

export const getProfitReport = async (params = {}, force = false) => {
  const cleanParams = normalizeParams(params)
  const cacheKey = buildCacheKey('report:profit', cleanParams)
  const data = await fetchWithCache(
    cacheKey,
    CACHE_TTL,
    async () => {
      const res = await api.get('/reports/profit', { params: cleanParams })
      return res.data.data
    },
    { force }
  )
  return { data: { data } }
}
