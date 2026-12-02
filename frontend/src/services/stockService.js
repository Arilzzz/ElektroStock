import api from './api'
import { getCache, setCache, clearAllCache } from '@/utils/cache'

const CACHE_TTL = 10 * 60 // 10 menit

export const stockIn = (data) => {
  clearAllCache()
  return api.post('/stock/in', data)
}

export const stockOut = (data) => {
  clearAllCache()
  return api.post('/stock/out', data)
}

export const getStockHistory = async (params = {}) => {
  const cacheKey = `stockHistory:${JSON.stringify(params)}`
  const cached = getCache(cacheKey)
  if (cached) return { data: { data: cached } }
  const res = await api.get('/stock/history', { params })
  setCache(cacheKey, res.data.data, CACHE_TTL)
  return res
}

export const getStockTransaction = async (id) => {
  const cacheKey = `stockTransaction:${id}`
  const cached = getCache(cacheKey)
  if (cached) return { data: cached }
  const res = await api.get(`/stock/history/${id}`)
  setCache(cacheKey, res.data, CACHE_TTL)
  return res
}
