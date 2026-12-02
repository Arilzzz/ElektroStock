import api from './api'
import { getCache, setCache } from '@/utils/cache'

const CACHE_TTL = 10 * 60 // 10 menit

export const getStockReport = async (params = {}) => {
  const cacheKey = `report:stock:${JSON.stringify(params)}`
  const cached = getCache(cacheKey)
  if (cached) return { data: { data: cached } }
  const res = await api.get('/reports/stock', { params })
  setCache(cacheKey, res.data.data, CACHE_TTL)
  return res
}

export const getTransactionReport = async (params = {}) => {
  const cacheKey = `report:transaction:${JSON.stringify(params)}`
  const cached = getCache(cacheKey)
  if (cached) return { data: { data: cached } }
  const res = await api.get('/reports/transactions', { params })
  setCache(cacheKey, res.data.data, CACHE_TTL)
  return res
}

export const getProfitReport = async (params = {}) => {
  const cacheKey = `report:profit:${JSON.stringify(params)}`
  const cached = getCache(cacheKey)
  if (cached) return { data: { data: cached } }
  const res = await api.get('/reports/profit', { params })
  setCache(cacheKey, res.data.data, CACHE_TTL)
  return res
}
