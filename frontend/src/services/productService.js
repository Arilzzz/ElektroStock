import api from './api'
import { getCache, setCache, clearAllCache } from '@/utils/cache'

const CACHE_TTL = 10 * 60 // 10 menit

export const getProducts = async (params = {}) => {
  const cacheKey = `products:${JSON.stringify(params)}`
  const cached = getCache(cacheKey)
  if (cached) return { data: { data: cached } }
  const res = await api.get('/products', { params })
  setCache(cacheKey, res.data.data, CACHE_TTL)
  return res
}

export const getProduct = async (id) => {
  const cacheKey = `product:${id}`
  const cached = getCache(cacheKey)
  if (cached) return { data: { data: cached } }
  const res = await api.get(`/products/${id}`)
  setCache(cacheKey, res.data.data, CACHE_TTL)
  return res
}

export const createProduct = (data) => {
  clearAllCache()
  const isFormData = data instanceof FormData
  return api.post('/products', data, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  })
}

export const updateProduct = (id, data) => {
  clearAllCache()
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
  clearAllCache()
  return api.delete(`/products/${id}`)
}
