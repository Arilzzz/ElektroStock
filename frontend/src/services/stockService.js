import api from './api'
import { buildCacheKey, clearCache, clearCacheByPrefix, fetchWithCache, normalizeParams } from '@/utils/cache'

const CACHE_TTL = 10 * 60 // 10 menit

const invalidateStockRelatedCache = () => {
  clearCache('dashboard')
  clearCacheByPrefix('products:')
  clearCacheByPrefix('product:')
  clearCacheByPrefix('stockHistory:')
  clearCacheByPrefix('report:')
}

export const stockIn = (data) => {
  invalidateStockRelatedCache()
  return api.post('/stock/in', data)
}

export const stockOut = (data) => {
  invalidateStockRelatedCache()
  return api.post('/stock/out', data)
}

export const getStockHistory = async (params = {}, force = false) => {
  const cleanParams = normalizeParams(params)
  const cacheKey = buildCacheKey('stockHistory', cleanParams)
  const data = await fetchWithCache(
    cacheKey,
    CACHE_TTL,
    async () => {
      const res = await api.get('/stock/history', { params: cleanParams })
      return res.data.data
    },
    { force }
  )
  return { data: { data } }
}

export const getStockTransaction = async (id, force = false) => {
  const data = await fetchWithCache(
    `stockTransaction:${id}`,
    CACHE_TTL,
    async () => {
      const res = await api.get(`/stock/history/${id}`)
      return res.data
    },
    { force }
  )
  return { data }
}
