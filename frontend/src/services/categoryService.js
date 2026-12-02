import api from './api'
import { getCache, setCache, clearAllCache } from '@/utils/cache'

const CACHE_TTL = 10 * 60 // 10 menit

export const getCategories = async () => {
  const cacheKey = 'categories'
  const cached = getCache(cacheKey)
  if (cached) return { data: { data: cached } }
  const res = await api.get('/categories')
  const sorted = (res.data.data || []).sort((a, b) =>
    (a.name || '').toLowerCase().localeCompare((b.name || '').toLowerCase())
  )
  setCache(cacheKey, sorted, CACHE_TTL)
  return { data: { data: sorted } }
}

export const getCategory = (id) => {
  return api.get(`/categories/${id}`)
}

export const createCategory = (data) => {
  clearAllCache()
  return api.post('/categories', data)
}

export const updateCategory = (id, data) => {
  clearAllCache()
  return api.put(`/categories/${id}`, data)
}

export const deleteCategory = (id) => {
  clearAllCache()
  return api.delete(`/categories/${id}`)
}
