<script setup>
/**
 * TransactionDetailModal.vue
 * Menampilkan detail lengkap sebuah transaksi stok.
 *
 * Props:
 *  - show: Boolean — visibilitas modal
 *  - transaction: Object — data transaksi dari StockHistory
 *
 * Emits:
 *  - close — modal ditutup
 *  - view-receipt — tombol "Lihat Struk" diklik, payload: transaction
 */
import { computed } from 'vue'
import { X, Receipt, ArrowDownRight, ArrowUpRight } from 'lucide-vue-next'

const props = defineProps({
  show: { type: Boolean, default: false },
  transaction: { type: Object, default: null },
})

const emit = defineEmits(['close', 'view-receipt'])

const isStockIn = computed(() => props.transaction?.type === 'IN')

const formatRp = (val) => {
  if (val === null || val === undefined) return '-'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(val)
}

const formatDt = (val) => {
  if (!val) return '-'
  return new Date(val).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-if="show && transaction"
        class="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        @click.self="emit('close')"
      >
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh] overflow-y-auto">

          <!-- Header -->
          <div class="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
            <div class="flex items-center gap-3">
              <h3 class="font-bold text-slate-800 text-base">Detail Transaksi</h3>
              <span
                class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold"
                :class="isStockIn ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'"
              >
                <ArrowDownRight v-if="isStockIn" :size="13" />
                <ArrowUpRight v-else :size="13" />
                {{ transaction.type }}
              </span>
            </div>
            <button
              @click="emit('close')"
              class="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
            >
              <X :size="18" />
            </button>
          </div>

          <!-- Body -->
          <div class="px-6 py-5 space-y-5 overflow-y-auto">

            <!-- Info Transaksi -->
            <div>
              <p class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Info Transaksi</p>
              <div class="grid grid-cols-2 gap-x-6 gap-y-3">
                <div>
                  <p class="text-xs text-slate-400">ID Transaksi</p>
                  <p class="text-sm font-semibold text-slate-800">#{{ transaction.id }}</p>
                </div>
                <div>
                  <p class="text-xs text-slate-400">Admin</p>
                  <p class="text-sm font-semibold text-slate-800">{{ transaction.creator?.name || 'Admin' }}</p>
                </div>
                <div class="col-span-2">
                  <p class="text-xs text-slate-400">Tanggal</p>
                  <p class="text-sm font-semibold text-slate-800">{{ formatDt(transaction.transaction_date) }}</p>
                </div>
              </div>
            </div>

            <div class="border-t border-slate-100" />

            <!-- Detail Produk -->
            <div>
              <p class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Detail Produk</p>
              <div class="grid grid-cols-2 gap-x-6 gap-y-3">
                <div class="col-span-2">
                  <p class="text-xs text-slate-400">Nama Produk</p>
                  <p class="text-sm font-semibold text-slate-800">{{ transaction.product_name_snapshot || '-' }}</p>
                </div>
                <div>
                  <p class="text-xs text-slate-400">Kode Produk</p>
                  <p class="text-sm font-mono font-semibold text-slate-700">{{ transaction.product_code_snapshot || '-' }}</p>
                </div>
                <div>
                  <p class="text-xs text-slate-400">Brand</p>
                  <p class="text-sm font-semibold text-slate-800">{{ transaction.brand_name_snapshot || '-' }}</p>
                </div>
                <div class="col-span-2">
                  <p class="text-xs text-slate-400">Model</p>
                  <p class="text-sm font-semibold text-slate-800">{{ transaction.product_type_snapshot || '-' }}</p>
                </div>
              </div>
            </div>

            <div class="border-t border-slate-100" />

            <!-- Detail Transaksi -->
            <div>
              <p class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Detail Transaksi</p>
              <div class="grid grid-cols-2 gap-x-6 gap-y-3">
                <div>
                  <p class="text-xs text-slate-400">Jumlah (Qty)</p>
                  <p
                    class="text-sm font-extrabold"
                    :class="isStockIn ? 'text-emerald-700' : 'text-rose-700'"
                  >
                    {{ isStockIn ? '+' : '-' }}{{ transaction.quantity }} unit
                  </p>
                </div>
                <div>
                  <p class="text-xs text-slate-400">Harga Beli</p>
                  <p class="text-sm font-semibold text-slate-800">{{ formatRp(transaction.purchase_price) }}</p>
                </div>
                <div>
                  <p class="text-xs text-slate-400">Harga Jual</p>
                  <p class="text-sm font-semibold text-blue-700">{{ formatRp(transaction.selling_price) }}</p>
                </div>
                <div class="col-span-2">
                  <p class="text-xs text-slate-400">Keterangan</p>
                  <p class="text-sm font-medium text-slate-700">{{ transaction.description || '-' }}</p>
                </div>
              </div>
            </div>

          </div>

          <!-- Footer Buttons -->
          <div class="px-6 pb-6 pt-2 flex gap-2 shrink-0 border-t border-slate-100 mt-2">
            <button
              @click="emit('view-receipt', transaction)"
              class="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 active:bg-blue-800 transition"
            >
              <Receipt :size="15" />
              Lihat Struk
            </button>
            <button
              @click="emit('close')"
              class="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Tutup
            </button>
          </div>

        </div>
      </div>
    </Transition>
  </Teleport>
</template>
