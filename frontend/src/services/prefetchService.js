import { getMe } from './authService'
import { getBrands } from './brandService'
import { getCategories } from './categoryService'
import { getDashboard } from './dashboardService'
import { getProducts } from './productService'
import { getProfitReport, getStockReport, getTransactionReport } from './reportService'
import { getStockHistory } from './stockService'
import { hasValidCache } from '@/utils/cache'

let activePrefetchPromise = null

/**
 * Memeriksa apakah seluruh cache data inti aplikasi sudah tersedia.
 */
export function isCoreCacheReady() {
  const currentYear = new Date().getFullYear()
  return (
    hasValidCache('dashboard') &&
    hasValidCache('categories') &&
    hasValidCache('brands') &&
    hasValidCache('products:{}') &&
    hasValidCache('stockHistory:{}') &&
    hasValidCache('report:stock:{}') &&
    hasValidCache('report:transaction:{}') &&
    hasValidCache(`report:profit:${JSON.stringify({ year: currentYear })}`)
  )
}

/**
 * Meload semua data inti aplikasi secara paralel agar saat berpindah halaman
 * (Stock In/Out, Produk, Kategori, Brand, Riwayat Stok, Laporan, Profil)
 * tidak perlu menunggu loading API lagi.
 */
export function prefetchAllAppData({ force = false } = {}) {
  if (!force && activePrefetchPromise) {
    return activePrefetchPromise
  }

  const currentYear = new Date().getFullYear()

  const run = Promise.allSettled([
    getDashboard(force),
    getCategories(force),
    getBrands(force),
    getProducts({}, force),
    getStockHistory({}, force),
    getStockReport({}, force),
    getTransactionReport({}, force),
    getProfitReport({ year: currentYear }, force),
    getMe(force),
  ]).finally(() => {
    if (activePrefetchPromise === run) {
      activePrefetchPromise = null
    }
  })

  activePrefetchPromise = run
  return run
}
