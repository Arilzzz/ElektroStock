import api from './api'
import { clearCache, clearCacheByPrefix, fetchWithCache } from '@/utils/cache'

const CACHE_TTL = 10 * 60 // 10 menit

export const getBrands = async (force = false) => {
  const data = await fetchWithCache(
    'brands',
    CACHE_TTL,
    async () => {
      const res = await api.get('/brands')
      return (res.data.data || []).sort((a, b) =>
        (a.name || '').toLowerCase().localeCompare((b.name || '').toLowerCase())
      )
    },
    { force }
  )
  return { data: { data } }
}

export const getBrand = async (id, force = false) => {
  const data = await fetchWithCache(
    `brand:${id}`,
    CACHE_TTL,
    async () => {
      const res = await api.get(`/brands/${id}`)
      return res.data.data
    },
    { force }
  )
  return { data: { data } }
}

const invalidateBrandRelatedCache = () => {
  clearCache('brands')
  clearCacheByPrefix('brand:')
  clearCache('dashboard')
  clearCacheByPrefix('products:')
  clearCacheByPrefix('product:')
  clearCacheByPrefix('report:')
}

export const createBrand = (data) => {
  invalidateBrandRelatedCache()
  return api.post('/brands', data)
}

export const updateBrand = (id, data) => {
  invalidateBrandRelatedCache()
  return api.put(`/brands/${id}`, data)
}

export const deleteBrand = (id) => {
  invalidateBrandRelatedCache()
  return api.delete(`/brands/${id}`)
}
