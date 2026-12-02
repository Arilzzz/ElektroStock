<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  LayoutDashboard,
  Package,
  Tags,
  Warehouse,
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  BarChart3,
  LogOut,
  Menu,
  X,
  User,
  ArrowLeft,
  AlertTriangle,
} from 'lucide-vue-next'

import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '../stores/auth'
import { logout as apiLogout } from '../services/authService'
import { getCategories } from '../services/categoryService'
import { getBrands } from '../services/brandService'
import { getDashboard } from '../services/dashboardService'
import { getStockHistory } from '../services/stockService'
import { getStockReport, getTransactionReport } from '../services/reportService'
import { getProducts } from '../services/productService'
import { getProductImageUrl } from '../utils/productImage'
import logoImg from '../assets/logo-lems.png'

const router = useRouter()
const route = useRoute()
const { user, logout } = useAuth()

const isMobileMenuOpen = ref(false)
const showLogoutConfirm = ref(false)
const isLoggingOut = ref(false)

const closeMobileMenu = () => {
  isMobileMenuOpen.value = false
}

const toggleMobileMenu = () => {
  isMobileMenuOpen.value = !isMobileMenuOpen.value
}

const canGoBack = computed(() => {
  return route.path !== '/dashboard' && route.path !== '/'
})

const currentPageTitle = computed(() => {
  const p = route.path
  if (p.startsWith('/products')) return 'Produk'
  if (p.startsWith('/categories')) return 'Kategori'
  if (p.startsWith('/brands')) return 'Brand'
  if (p.startsWith('/stock/in')) return 'Stock In'
  if (p.startsWith('/stock/out')) return 'Stock Out'
  if (p.startsWith('/stock/history')) return 'Riwayat Stok'
  if (p.startsWith('/reports')) return 'Laporan'
  if (p.startsWith('/profile')) return 'Profil Pengguna'
  return 'Dashboard'
})

const goBack = () => {
  if (window.history.length > 1 && window.history.state?.back) {
    router.back()
  } else {
    router.push('/dashboard')
  }
}

const confirmLogout = () => {
  showLogoutConfirm.value = true
  closeMobileMenu()
}

const cancelLogout = () => {
  showLogoutConfirm.value = false
}

const handleLogout = async () => {
  isLoggingOut.value = true
  try {
    await apiLogout()
  } catch (e) {
    // ignore network/auth errors during logout
  } finally {
    logout()
    showLogoutConfirm.value = false
    isLoggingOut.value = false
    router.push('/login')
  }
}

// Prefetch data umum ke cache saat app pertama kali load
// sehingga halaman lain tidak perlu load dari API lagi
onMounted(async () => {
  try {
    await Promise.all([
      getCategories(),
      getBrands(),
      getDashboard(),
      getProducts(),
      getStockHistory({}),
      getStockReport({}),
      getTransactionReport({}),
    ])
  } catch (e) {
    // prefetch gagal tidak masalah, komponen masing-masing akan handle sendiri
  }
})

const navLinks = [
  { name: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { name: 'Produk', to: '/products', icon: Package },
  { name: 'Kategori', to: '/categories', icon: Tags },
  { name: 'Brand / Merek', to: '/brands', icon: Warehouse },
  { type: 'divider' },
  { name: 'Stock In', to: '/stock/in', icon: ArrowDownToLine },
  { name: 'Stock Out', to: '/stock/out', icon: ArrowUpFromLine },
  { name: 'Riwayat Stok', to: '/stock/history', icon: History },
  { type: 'divider' },
  { name: 'Laporan', to: '/reports', icon: BarChart3 },
  { type: 'divider' },
  { name: 'Profil Saya', to: '/profile', icon: User },
]
</script>

<template>
  <div class="min-h-screen bg-slate-100 flex flex-col md:flex-row antialiased">

    <!-- ===== LOGOUT CONFIRM DIALOG ===== -->
    <Teleport to="body">
      <div
        v-if="showLogoutConfirm"
        class="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        @click.self="cancelLogout"
      >
        <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 flex flex-col items-center gap-4 animate-in fade-in zoom-in-95 duration-200">
          <div class="h-14 w-14 rounded-full bg-red-100 flex items-center justify-center text-red-600">
            <AlertTriangle :size="28" />
          </div>
          <div class="text-center">
            <h3 class="text-base font-bold text-slate-800">Konfirmasi Logout</h3>
            <p class="text-sm text-slate-500 mt-1">
              Apakah Anda yakin ingin keluar dari aplikasi?<br />
              Semua sesi akan diakhiri.
            </p>
          </div>
          <div class="flex items-center gap-3 w-full">
            <button
              @click="cancelLogout"
              class="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition"
            >
              Batal
            </button>
            <button
              @click="handleLogout"
              :disabled="isLoggingOut"
              class="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 active:bg-red-800 disabled:opacity-60 transition"
            >
              {{ isLoggingOut ? 'Keluar...' : 'Ya, Keluar' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Backdrop Overlay for Mobile -->
    <div
      v-if="isMobileMenuOpen"
      @click="closeMobileMenu"
      class="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs md:hidden transition-opacity"
    ></div>

    <!-- Sidebar Drawer -->
    <aside
      class="fixed inset-y-0 left-0 z-50 w-72 md:w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 ease-in-out md:translate-x-0"
      :class="isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'"
    >
      <!-- Logo & Close Button -->
      <div class="flex h-16 items-center justify-between border-b border-slate-100 px-4 md:px-5">
        <div class="flex items-center gap-3 min-w-0">
          <img
            :src="logoImg"
            alt="Lilik Elektronik Logo"
            class="h-10 w-10 object-contain shrink-0"
          />
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 leading-tight">
              <span class="text-sm font-extrabold text-slate-800 tracking-tight">Lilik</span>
              <span class="text-sm font-extrabold bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 bg-clip-text text-transparent tracking-tight">Elektronik</span>
            </div>
            <div class="flex items-center gap-1.5 mt-0.5">
              <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Stock Management</span>
            </div>
          </div>
        </div>
        <button
          @click="closeMobileMenu"
          class="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 active:bg-slate-200 transition"
          aria-label="Tutup Menu"
        >
          <X :size="20" />
        </button>
      </div>

      <!-- Navigation Links -->
      <nav class="flex-1 overflow-y-auto px-3.5 py-4 space-y-1">
        <template v-for="(item, idx) in navLinks" :key="idx">
          <div v-if="item.type === 'divider'" class="my-3 border-t border-slate-100 mx-2"></div>
          <RouterLink
            v-else
            :to="item.to"
            @click="closeMobileMenu"
            class="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition duration-150"
            :class="
              route.path.startsWith(item.to)
                ? 'bg-blue-50 text-blue-700 font-semibold shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200'
            "
          >
            <component
              :is="item.icon"
              :size="18"
              :class="route.path.startsWith(item.to) ? 'text-blue-600' : 'text-slate-400'"
            />
            <span>{{ item.name }}</span>
          </RouterLink>
        </template>
      </nav>

      <!-- User Profile & Logout -->
      <div class="border-t border-slate-100 p-3.5 bg-slate-50/50">
        <RouterLink
          to="/profile"
          @click="closeMobileMenu"
          class="flex items-center gap-3 px-2 py-2 mb-2 rounded-xl hover:bg-white hover:shadow-2xs transition group"
          title="Buka Halaman Profil"
        >
          <div class="h-9 w-9 rounded-full overflow-hidden bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shrink-0 border border-slate-200">
            <img v-if="user?.avatar" :src="getProductImageUrl(user.avatar)" alt="Avatar" class="h-full w-full object-cover" />
            <span v-else>{{ user?.name ? user.name.charAt(0).toUpperCase() : 'A' }}</span>
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-xs font-semibold text-slate-800 truncate group-hover:text-blue-600 transition">{{ user?.name || 'Admin Lilik Elektronik' }}</p>
            <p class="text-[11px] text-slate-400 truncate">{{ user?.email || 'admin@lilikelektronik.test' }}</p>
          </div>
        </RouterLink>

        <button
          @click="confirmLogout"
          class="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 active:bg-red-100 active:scale-95 transition"
        >
          <LogOut :size="16" />
          <span>Keluar (Logout)</span>
        </button>
      </div>
    </aside>

    <!-- Main Content Area -->
    <div class="flex-1 md:ml-64 flex flex-col min-w-0 min-h-screen">
      <!-- Topbar -->
      <header class="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-3.5 sm:px-6 md:px-8 backdrop-blur-xs">
        <div class="flex items-center gap-2 sm:gap-3 min-w-0">
          <!-- Mobile Back Button -->
          <button
            v-if="canGoBack"
            @click="goBack"
            type="button"
            class="md:hidden inline-flex items-center gap-1 rounded-xl bg-blue-50 border border-blue-200/80 px-2.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 active:bg-blue-200 active:scale-95 transition shrink-0 shadow-2xs"
            title="Kembali ke halaman sebelumnya"
            aria-label="Kembali"
          >
            <ArrowLeft :size="15" />
            <span class="text-[11px] sm:text-xs">Kembali</span>
          </button>

          <!-- Toggle Mobile Menu -->
          <button
            @click="toggleMobileMenu"
            class="md:hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100 active:bg-slate-200 focus:outline-none transition shrink-0"
            aria-label="Buka Menu"
          >
            <Menu :size="20" />
          </button>

          <!-- Desktop Topbar -->
          <div class="hidden md:flex items-center gap-3">
            <img
              :src="logoImg"
              alt="Lilik Elektronik"
              class="h-8 w-8 object-contain"
            />
            <div class="flex items-center gap-1.5 leading-none">
              <span class="text-base font-black text-slate-800 tracking-tight">Lilik</span>
              <span class="text-base font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 bg-clip-text text-transparent tracking-tight">Elektronik</span>
            </div>
            <div class="h-4 w-px bg-slate-200 mx-1"></div>
            <span class="text-sm font-semibold text-slate-600">{{ currentPageTitle }}</span>
          </div>

          <!-- Mobile Topbar -->
          <div class="md:hidden flex items-center gap-2 min-w-0">
            <img
              :src="logoImg"
              alt="Lilik Elektronik"
              class="h-8 w-8 object-contain shrink-0"
            />
            <div class="min-w-0 flex flex-col justify-center">
              <div class="flex items-center gap-1 leading-none">
                <span class="text-xs font-black text-slate-800 tracking-tight">Lilik</span>
                <span class="text-xs font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 bg-clip-text text-transparent tracking-tight">Elektronik</span>
              </div>
              <p class="text-[11px] font-semibold text-slate-500 truncate leading-tight mt-0.5">
                {{ currentPageTitle }}
              </p>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200">
            <span class="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Online
          </span>
          <RouterLink
            to="/profile"
            class="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition"
            title="Buka Profil"
          >
            <div class="h-5 w-5 rounded-full overflow-hidden bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">
              <img v-if="user?.avatar" :src="getProductImageUrl(user.avatar)" alt="Avatar" class="h-full w-full object-cover" />
              <span v-else>{{ user?.name ? user.name.charAt(0).toUpperCase() : 'A' }}</span>
            </div>
            <span>{{ user?.name || 'Admin' }}</span>
          </RouterLink>
        </div>
      </header>

      <!-- Page Content -->
      <main class="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto">
        <RouterView />
      </main>
    </div>
  </div>
</template>
