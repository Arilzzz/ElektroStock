<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getDashboard } from '../../services/dashboardService'
import { isCoreCacheReady, prefetchAllAppData } from '../../services/prefetchService'
import { clearCache, getCache, hasValidCache } from '../../utils/cache'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import LoadingSpinner from '../../components/common/LoadingSpinner.vue'
import {
  Package,
  Boxes,
  AlertTriangle,
  XCircle,
  Tags,
  Warehouse,
  ArrowDownToLine,
  ArrowUpFromLine,
  Plus,
  TrendingUp,
  History,
  ArrowRight,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Zap,
  ShieldCheck,
  BookOpen,
} from 'lucide-vue-next'

const router = useRouter()
const loading = ref(!(hasValidCache('dashboard') && isCoreCacheReady()))
const refreshing = ref(false)
const errorMessage = ref('')
const dashboard = ref(getCache('dashboard'))

// Pagination: Stok Rendah (5 per page)
const stockPage = ref(1)
const STOCK_PER_PAGE = 5

// Pagination: Transaksi (5 per page)
const txPage = ref(1)
const TX_PER_PAGE = 5

const allStockAlerts = computed(() => {
  if (!dashboard.value) return []
  return [
    ...(dashboard.value.out_of_stock_products || []).map(p => ({ ...p, _alertType: 'out' })),
    ...(dashboard.value.low_stock_products || []).map(p => ({ ...p, _alertType: 'low' })),
  ]
})

const totalStockPages = computed(() => Math.max(1, Math.ceil(allStockAlerts.value.length / STOCK_PER_PAGE)))
const pagedStockAlerts = computed(() => {
  const start = (stockPage.value - 1) * STOCK_PER_PAGE
  return allStockAlerts.value.slice(start, start + STOCK_PER_PAGE)
})

const allTransactions = computed(() => dashboard.value?.recent_transactions || [])
const totalTxPages = computed(() => Math.max(1, Math.ceil(allTransactions.value.length / TX_PER_PAGE)))
const pagedTransactions = computed(() => {
  const start = (txPage.value - 1) * TX_PER_PAGE
  return allTransactions.value.slice(start, start + TX_PER_PAGE)
})

const loadDashboardData = async (forceRefresh = false) => {
  const allReady = !forceRefresh && hasValidCache('dashboard') && isCoreCacheReady()
  if (forceRefresh) {
    clearCache('dashboard')
    refreshing.value = true
  } else if (!allReady) {
    loading.value = true
  }
  errorMessage.value = ''
  stockPage.value = 1
  txPage.value = 1
  try {
    // Pastikan dashboard dan seluruh data inti (kategori, brand, produk, riwayat, laporan)
    // selesai diload paralel sebelum dashboard dianggap siap.
    const [res] = await Promise.all([
      getDashboard(forceRefresh),
      prefetchAllAppData({ force: forceRefresh }),
    ])
    dashboard.value = res.data.data
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'Gagal memuat data dashboard.'
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

onMounted(() => {
  loadDashboardData()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Header & Quick Actions -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-xl sm:text-2xl font-black text-slate-800 flex items-center gap-2">
          <span>Dashboard Inventaris</span>
          <span class="inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700">
            Realtime
          </span>
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 mt-0.5">
          Monitoring pergerakan stok, kondisi gudang, dan performa penjualan Lilik Elektronik.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <!-- Reload Button -->
        <button
          @click="loadDashboardData(true)"
          :disabled="refreshing"
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 active:scale-95 transition disabled:opacity-50"
          title="Refresh data"
        >
          <RefreshCw :size="14" :class="refreshing ? 'animate-spin' : ''" />
          <span class="hidden sm:inline">{{ refreshing ? 'Memuat...' : 'Refresh' }}</span>
        </button>

        <button
          @click="router.push('/stock/in')"
          class="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-blue-700 active:scale-95 transition"
        >
          <ArrowDownToLine :size="16" />
          <span>+ Stock In</span>
        </button>

        <button
          @click="router.push('/stock/out')"
          class="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-slate-900 active:scale-95 transition"
        >
          <ArrowUpFromLine :size="16" />
          <span>Stock Out</span>
        </button>

        <button
          @click="router.push('/products')"
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 active:scale-95 transition"
        >
          <Plus :size="16" />
          <span>Produk</span>
        </button>
      </div>
    </div>

    <LoadingSpinner v-if="loading" text="Menyiapkan data dashboard..." />

    <div v-else-if="errorMessage" class="rounded-2xl bg-red-50 p-5 text-sm text-red-600 border border-red-200">
      {{ errorMessage }}
    </div>

    <template v-else-if="dashboard">
      <!-- 1. STATS GRID (6 Key Cards) -->
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div class="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:shadow-md transition">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Total Produk</span>
            <div class="rounded-lg bg-blue-50 p-2 text-blue-600"><Package :size="16" /></div>
          </div>
          <p class="mt-2 text-xl sm:text-2xl font-black text-slate-900">{{ dashboard.statistics.total_products }}</p>
          <p class="text-[11px] text-slate-400 mt-0.5">Item terdaftar</p>
        </div>

        <div class="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:shadow-md transition">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Total Stok</span>
            <div class="rounded-lg bg-emerald-50 p-2 text-emerald-600"><Boxes :size="16" /></div>
          </div>
          <p class="mt-2 text-xl sm:text-2xl font-black text-emerald-600">{{ dashboard.statistics.total_stock }}</p>
          <p class="text-[11px] text-slate-400 mt-0.5">Unit di gudang</p>
        </div>

        <div class="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 shadow-xs hover:shadow-md transition">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold text-amber-700 uppercase tracking-wide">Stok Menipis</span>
            <div class="rounded-lg bg-amber-100 p-2 text-amber-700"><AlertTriangle :size="16" /></div>
          </div>
          <p class="mt-2 text-xl sm:text-2xl font-black text-amber-700">{{ dashboard.statistics.low_stock }}</p>
          <p class="text-[11px] text-amber-600 font-medium mt-0.5">Perlu restock</p>
        </div>

        <div class="rounded-2xl border border-red-200/80 bg-red-50/40 p-4 shadow-xs hover:shadow-md transition">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold text-red-700 uppercase tracking-wide">Stok Habis</span>
            <div class="rounded-lg bg-red-100 p-2 text-red-700"><XCircle :size="16" /></div>
          </div>
          <p class="mt-2 text-xl sm:text-2xl font-black text-red-700">{{ dashboard.statistics.out_of_stock }}</p>
          <p class="text-[11px] text-red-600 font-medium mt-0.5">Segera isi stok</p>
        </div>

        <div class="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:shadow-md transition">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Kategori</span>
            <div class="rounded-lg bg-indigo-50 p-2 text-indigo-600"><Tags :size="16" /></div>
          </div>
          <p class="mt-2 text-xl sm:text-2xl font-black text-slate-900">{{ dashboard.statistics.total_categories }}</p>
          <p class="text-[11px] text-slate-400 mt-0.5">Kategori aktif</p>
        </div>

        <div class="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:shadow-md transition">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Brand Merek</span>
            <div class="rounded-lg bg-purple-50 p-2 text-purple-600"><Warehouse :size="16" /></div>
          </div>
          <p class="mt-2 text-xl sm:text-2xl font-black text-slate-900">{{ dashboard.statistics.total_brands }}</p>
          <p class="text-[11px] text-slate-400 mt-0.5">Merk terdaftar</p>
        </div>
      </div>

      <!-- 2. FINANCIAL HIGHLIGHT -->
      <div class="rounded-2xl border border-blue-100 bg-linear-to-r from-blue-900 via-indigo-900 to-slate-900 p-5 sm:p-6 text-white shadow-md">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div class="flex items-center gap-2.5">
            <div class="p-2 rounded-xl bg-white/10 backdrop-blur-xs text-yellow-400">
              <TrendingUp :size="20" />
            </div>
            <div>
              <h2 class="text-base sm:text-lg font-bold">Ringkasan Operasional Penjualan</h2>
              <p class="text-xs text-slate-300">Kalkulasi periode bulan ini ({{ dashboard.financial.month }})</p>
            </div>
          </div>
          <button
            @click="router.push('/reports')"
            class="text-xs font-semibold text-blue-200 hover:text-white flex items-center gap-1 self-start sm:self-auto transition"
          >
            Lihat Laporan Lengkap <ArrowRight :size="13" />
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
          <div>
            <span class="text-xs text-slate-300 block">Total Penjualan (Revenue)</span>
            <span class="text-xl sm:text-2xl font-black text-white mt-1 block">
              {{ formatCurrency(dashboard.financial.revenue) }}
            </span>
          </div>
          <div>
            <span class="text-xs text-slate-300 block">Total Modal Pokok (HPP)</span>
            <span class="text-xl sm:text-2xl font-black text-slate-300 mt-1 block">
              {{ formatCurrency(dashboard.financial.cost) }}
            </span>
          </div>
          <div>
            <span class="text-xs text-emerald-300 block font-semibold">Keuntungan Operasional (Profit)</span>
            <span class="text-xl sm:text-2xl font-black text-emerald-400 mt-1 block">
              {{ formatCurrency(dashboard.financial.profit) }}
            </span>
          </div>
        </div>
      </div>

      <!-- 3. TWO-COLUMN SPLIT: Peringatan Stok & Transaksi Terbaru -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Left: Peringatan Stok (Paginated) -->
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col gap-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <AlertTriangle :size="18" class="text-amber-500" />
              <h3 class="text-sm sm:text-base font-bold text-slate-800">Peringatan Stok Rendah</h3>
              <span v-if="allStockAlerts.length > 0" class="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
                {{ allStockAlerts.length }}
              </span>
            </div>
            <button @click="router.push('/products')" class="text-xs font-semibold text-blue-600 hover:underline">
              Semua Produk
            </button>
          </div>

          <!-- Empty state -->
          <div v-if="allStockAlerts.length === 0" class="flex-1 flex flex-col items-center justify-center py-8 text-center text-slate-400">
            <p class="text-3xl mb-2">🎉</p>
            <p class="text-xs sm:text-sm font-semibold text-slate-600">Semua stok produk dalam kondisi aman!</p>
            <p class="text-xs text-slate-400 mt-1">Tidak ada produk yang perlu direstok.</p>
          </div>

          <!-- Paginated list -->
          <div v-else class="flex-1 space-y-2.5 min-h-[220px]">
            <div
              v-for="p in pagedStockAlerts"
              :key="p._alertType + p.id"
              class="flex items-center justify-between rounded-xl p-3 border transition"
              :class="p._alertType === 'out'
                ? 'bg-red-50/60 border-red-100 hover:bg-red-50'
                : 'bg-amber-50/60 border-amber-100 hover:bg-amber-50'"
            >
              <div class="min-w-0 pr-3">
                <div class="text-xs sm:text-sm font-bold text-slate-900 truncate">{{ p.name }}</div>
                <div class="text-[11px] text-slate-500 font-mono">
                  {{ p.code }} • {{ p.brand?.name || '-' }}
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span
                  class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  :class="p._alertType === 'out' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'"
                >
                  {{ p._alertType === 'out' ? 'HABIS (0)' : `Sisa ${p.stock} ${p.unit}` }}
                </span>
                <button
                  @click="router.push('/stock/in')"
                  class="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-blue-700 transition active:scale-95"
                >
                  + Stok
                </button>
              </div>
            </div>
          </div>

          <!-- Pagination controls -->
          <div v-if="totalStockPages > 1" class="flex items-center justify-between pt-2 border-t border-slate-100">
            <span class="text-[11px] text-slate-400">
              Hal {{ stockPage }} / {{ totalStockPages }} ({{ allStockAlerts.length }} item)
            </span>
            <div class="flex items-center gap-1">
              <button
                @click="stockPage = Math.max(1, stockPage - 1)"
                :disabled="stockPage === 1"
                class="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition"
              >
                <ChevronLeft :size="14" />
              </button>
              <button
                @click="stockPage = Math.min(totalStockPages, stockPage + 1)"
                :disabled="stockPage === totalStockPages"
                class="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition"
              >
                <ChevronRight :size="14" />
              </button>
            </div>
          </div>
        </div>

        <!-- Right: Transaksi Mutasi (Paginated) -->
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col gap-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <History :size="18" class="text-blue-600" />
              <h3 class="text-sm sm:text-base font-bold text-slate-800">Transaksi Mutasi Terbaru</h3>
            </div>
            <button @click="router.push('/stock/history')" class="text-xs font-semibold text-blue-600 hover:underline">
              Lihat Riwayat
            </button>
          </div>

          <div v-if="allTransactions.length === 0" class="flex-1 flex flex-col items-center justify-center py-8 text-center text-slate-400">
            <p class="text-3xl mb-2">📋</p>
            <p class="text-xs sm:text-sm font-semibold">Belum ada aktivitas transaksi.</p>
          </div>

          <div v-else class="flex-1 space-y-2.5 min-h-[220px]">
            <div
              v-for="t in pagedTransactions"
              :key="t.id"
              class="flex items-center justify-between rounded-xl p-3 border border-slate-100 hover:bg-slate-50 transition"
            >
              <div class="flex items-center gap-3 min-w-0">
                <span
                  class="rounded-lg px-2 py-1 text-[11px] font-extrabold shrink-0"
                  :class="t.type === 'IN' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'"
                >
                  {{ t.type }}
                </span>
                <div class="min-w-0 truncate">
                  <div class="text-xs sm:text-sm font-bold text-slate-800 truncate">
                    {{ t.product_name_snapshot }}
                  </div>
                  <div class="text-[11px] text-slate-400">
                    {{ formatDate(t.transaction_date, true) }} • {{ t.creator?.name || 'Admin' }}
                  </div>
                </div>
              </div>
              <div class="text-right shrink-0 pl-2">
                <span
                  class="text-xs sm:text-sm font-extrabold block"
                  :class="t.type === 'IN' ? 'text-emerald-600' : 'text-rose-600'"
                >
                  {{ t.type === 'IN' ? '+' : '-' }}{{ t.quantity }}
                </span>
                <span class="text-[11px] text-slate-400 block font-medium">
                  {{ formatCurrency(t.type === 'IN' ? t.purchase_price : t.selling_price) }}
                </span>
              </div>
            </div>
          </div>

          <!-- Pagination controls -->
          <div v-if="totalTxPages > 1" class="flex items-center justify-between pt-2 border-t border-slate-100">
            <span class="text-[11px] text-slate-400">
              Hal {{ txPage }} / {{ totalTxPages }} ({{ allTransactions.length }} transaksi)
            </span>
            <div class="flex items-center gap-1">
              <button
                @click="txPage = Math.max(1, txPage - 1)"
                :disabled="txPage === 1"
                class="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition"
              >
                <ChevronLeft :size="14" />
              </button>
              <button
                @click="txPage = Math.min(totalTxPages, txPage + 1)"
                :disabled="txPage === totalTxPages"
                class="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition"
              >
                <ChevronRight :size="14" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 4. BOTTOM WIDGETS: Pintasan & Info -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <!-- Pintasan Cepat -->
        <div class="rounded-2xl border border-blue-200 bg-blue-50 p-5 space-y-3">
          <div class="flex items-center gap-2">
            <Zap :size="16" class="text-blue-600" />
            <h3 class="text-sm font-bold text-blue-800">Pintasan Cepat</h3>
          </div>
          <div class="space-y-2">
            <button @click="router.push('/stock/in')" class="flex w-full items-center gap-2 rounded-xl bg-white border border-blue-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 active:scale-95 transition text-left">
              <ArrowDownToLine :size="14" class="text-blue-500 shrink-0" /> Catat Stock Masuk
            </button>
            <button @click="router.push('/stock/out')" class="flex w-full items-center gap-2 rounded-xl bg-white border border-blue-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 active:scale-95 transition text-left">
              <ArrowUpFromLine :size="14" class="text-rose-500 shrink-0" /> Catat Stock Keluar
            </button>
            <button @click="router.push('/products')" class="flex w-full items-center gap-2 rounded-xl bg-white border border-blue-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 active:scale-95 transition text-left">
              <Package :size="14" class="text-indigo-500 shrink-0" /> Kelola Produk
            </button>
            <button @click="router.push('/reports')" class="flex w-full items-center gap-2 rounded-xl bg-white border border-blue-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 active:scale-95 transition text-left">
              <TrendingUp :size="14" class="text-emerald-500 shrink-0" /> Lihat Laporan
            </button>
          </div>
        </div>

        <!-- Status Gudang -->
        <div class="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div class="flex items-center gap-2">
            <ShieldCheck :size="16" class="text-emerald-600" />
            <h3 class="text-sm font-bold text-slate-800">Status Gudang</h3>
          </div>
          <div class="space-y-2.5">
            <div class="flex items-center justify-between text-xs">
              <span class="text-slate-500">Total SKU Produk</span>
              <span class="font-bold text-slate-800">{{ dashboard.statistics.total_products }}</span>
            </div>
            <div class="flex items-center justify-between text-xs">
              <span class="text-slate-500">Unit Stok Fisik</span>
              <span class="font-bold text-emerald-700">{{ dashboard.statistics.total_stock }}</span>
            </div>
            <div class="flex items-center justify-between text-xs">
              <span class="text-slate-500">Produk Menipis</span>
              <span class="font-bold text-amber-600">{{ dashboard.statistics.low_stock }}</span>
            </div>
            <div class="flex items-center justify-between text-xs">
              <span class="text-slate-500">Produk Habis</span>
              <span class="font-bold text-red-600">{{ dashboard.statistics.out_of_stock }}</span>
            </div>
            <div class="mt-1 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                class="h-2 rounded-full bg-emerald-500 transition-all"
                :style="`width: ${dashboard.statistics.total_products > 0 ? Math.round(((dashboard.statistics.total_products - dashboard.statistics.low_stock - dashboard.statistics.out_of_stock) / dashboard.statistics.total_products) * 100) : 100}%`"
              ></div>
            </div>
            <p class="text-[10px] text-slate-400">Produk dalam kondisi aman</p>
          </div>
        </div>

        <!-- Panduan Singkat -->
        <div class="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div class="flex items-center gap-2">
            <BookOpen :size="16" class="text-indigo-600" />
            <h3 class="text-sm font-bold text-slate-800">Panduan Sistem</h3>
          </div>
          <div class="space-y-2 text-xs text-slate-600">
            <div class="flex items-start gap-2">
              <span class="mt-0.5 h-5 w-5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0">1</span>
              <p><strong>Stock In</strong> — Tambah stok barang masuk dari supplier/distributor.</p>
            </div>
            <div class="flex items-start gap-2">
              <span class="mt-0.5 h-5 w-5 rounded-full bg-rose-100 text-rose-700 font-bold text-[10px] flex items-center justify-center shrink-0">2</span>
              <p><strong>Stock Out</strong> — Catat penjualan atau pengeluaran barang.</p>
            </div>
            <div class="flex items-start gap-2">
              <span class="mt-0.5 h-5 w-5 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px] flex items-center justify-center shrink-0">3</span>
              <p><strong>Riwayat Stok</strong> — Lihat semua mutasi & download struk.</p>
            </div>
            <div class="flex items-start gap-2">
              <span class="mt-0.5 h-5 w-5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px] flex items-center justify-center shrink-0">4</span>
              <p><strong>Laporan</strong> — Analisis stok, transaksi, & keuntungan.</p>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
