/**
 * Utility untuk mendapatkan URL absolut dari gambar produk secara aman dan konsisten.
 * Mendukung full URL (http/https), Blob URL (pratinjau upload baru), dan path penyimpanan storage Laravel.
 */
export const getProductImageUrl = (imageOrProduct) => {
  if (!imageOrProduct) return null

  let path = imageOrProduct
  let fallbackUrl = null

  if (typeof imageOrProduct === 'object') {
    path = imageOrProduct.image || imageOrProduct.avatar || null
    fallbackUrl = imageOrProduct.image_url || null
  }

  if ((!path || typeof path !== 'string') && fallbackUrl) {
    return fallbackUrl
  }

  if (!path || typeof path !== 'string') return null

  // Jika sudah merupakan URL lengkap atau blob
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('blob:') ||
    path.startsWith('data:')
  ) {
    return path
  }

  // Gunakan base URL API aktif agar selalu mengarah ke server yang sama (lokal / Vercel /api/api/)
  const apiBase = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/')
    .trim()
    .replace(/\/+$/, '')

  const cleanPath = path.replace(/^\/?(storage\/)?/, '')

  return `${apiBase}/storage/${cleanPath}`
}
