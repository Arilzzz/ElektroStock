import api from './api'
import { getCache, setCache, clearAllCache } from '@/utils/cache'

const CACHE_TTL = 10 * 60 // 10 menit

export const getBrands = async () => {
  const cacheKey = 'brands'
  const cached = getCache(cacheKey)
  if (cached) return { data: { data: cached } }
  const res = await api.get('/brands')
  const sorted = (res.data.data || []).sort((a, b) =>
    (a.name || '').toLowerCase().localeCompare((b.name || '').toLowerCase())
  )
  setCache(cacheKey, sorted, CACHE_TTL)
  return { data: { data: sorted } }
}

export const getBrand = async (id) => {
  const cacheKey = `brand:${id}`
  const cached = getCache(cacheKey)
  if (cached) return { data: { data: cached } }
  const res = await api.get(`/brands/${id}`)
  setCache(cacheKey, res.data.data, CACHE_TTL)
  return res
}

export const createBrand = (data) => {
  clearAllCache()
  return api.post('/brands', data)
}

export const updateBrand = (id, data) => {
  clearAllCache()
  return api.put(`/brands/${id}`, data)
}

export const deleteBrand = (id) => {
  clearAllCache()
  return api.delete(`/brands/${id}`)
}
