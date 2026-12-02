import api from './api'
import { buildCacheKey, clearCache, clearCacheByPrefix, fetchWithCache, normalizeParams } from '@/utils/cache'

const CACHE_TTL = 10 * 60 // 10 menit

export const getProducts = async (params = {}, force = false) => {
  const cleanParams = normalizeParams(params)
  const cacheKey = buildCacheKey('products', cleanParams)
  const data = await fetchWithCache(
    cacheKey,
    CACHE_TTL,
    async () => {
      const res = await api.get('/products', { params: cleanParams })
      return res.data.data
    },
    { force }
  )
  return { data: { data } }
}

export const getProduct = async (id, force = false) => {
  const data = await fetchWithCache(
    `product:${id}`,
    CACHE_TTL,
    async () => {
      const res = await api.get(`/products/${id}`)
      return res.data.data
    },
    { force }
  )
  return { data: { data } }
}

const invalidateProductRelatedCache = () => {
  clearCacheByPrefix('products:')
  clearCacheByPrefix('product:')
  clearCache('dashboard')
  clearCache('categories')
  clearCache('brands')
  clearCacheByPrefix('report:stock:')
}

export const createProduct = (data) => {
  invalidateProductRelatedCache()
  const isFormData = data instanceof FormData
  return api.post('/products', data, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  })
}

export const updateProduct = (id, data) => {
  invalidateProductRelatedCache()
  const isFormData = data instanceof FormData
  if (isFormData) {
    if (!data.has('_method')) data.append('_method', 'PUT')
    return api.post(`/products/${id}`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  }
  return api.put(`/products/${id}`, data)
}

export const deleteProduct = (id) => {
  invalidateProductRelatedCache()
  return api.delete(`/products/${id}`)
}
