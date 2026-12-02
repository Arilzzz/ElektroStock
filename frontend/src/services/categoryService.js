import api from './api'
import { clearCache, clearCacheByPrefix, fetchWithCache } from '@/utils/cache'

const CACHE_TTL = 10 * 60 // 10 menit

export const getCategories = async (force = false) => {
  const data = await fetchWithCache(
    'categories',
    CACHE_TTL,
    async () => {
      const res = await api.get('/categories')
      return (res.data.data || []).sort((a, b) =>
        (a.name || '').toLowerCase().localeCompare((b.name || '').toLowerCase())
      )
    },
    { force }
  )
  return { data: { data } }
}

export const getCategory = (id) => {
  return api.get(`/categories/${id}`)
}

const invalidateCategoryRelatedCache = () => {
  clearCache('categories')
  clearCache('dashboard')
  clearCacheByPrefix('products:')
  clearCacheByPrefix('product:')
  clearCacheByPrefix('report:')
}

export const createCategory = (data) => {
  invalidateCategoryRelatedCache()
  return api.post('/categories', data)
}

export const updateCategory = (id, data) => {
  invalidateCategoryRelatedCache()
  return api.put(`/categories/${id}`, data)
}

export const deleteCategory = (id) => {
  invalidateCategoryRelatedCache()
  return api.delete(`/categories/${id}`)
}
