<script setup>
/**
 * ReceiptModal.vue
 * Preview struk transaksi Stock In / Stock Out.
 * Fitur:
 *  - Preview struk dalam modal
 *  - Download PDF
 *  - QR Code berisi URL download struk (data URI base64)
 *
 * Props:
 *  - show: Boolean
 *  - transaction: Object { type, productName, productCode, brand, category,
 *                          quantity, unit, purchasePrice, sellingPrice,
 *                          date, description, adminName, transactionId }
 * Emits: close
 */
import { ref, computed, watch, nextTick } from 'vue'
import { X, Download, Printer, QrCode } from 'lucide-vue-next'
import QRCode from 'qrcode'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

const props = defineProps({
  show: { type: Boolean, default: false },
  transaction: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['close'])

const receiptRef = ref(null)
const qrDataUrl = ref('')
const generatingPdf = ref(false)

// Format currency
const formatRp = (val) => {
  if (!val && val !== 0) return '-'
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val)
}

// Format date
const formatDt = (val) => {
  if (!val) return '-'
  return new Date(val).toLocaleString('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

const isStockIn = computed(() => props.transaction?.type === 'IN')

// Generate QR code pointing to a JSON blob of the transaction (or any URL)
const generateQR = async () => {
  try {
    const payload = {
      id: props.transaction?.transactionId || '-',
      type: props.transaction?.type || '-',
      product: props.transaction?.productName || '-',
      qty: props.transaction?.quantity || 0,
      date: props.transaction?.date || '-',
    }
    qrDataUrl.value = await QRCode.toDataURL(JSON.stringify(payload), {
      width: 160, margin: 1, color: { dark: '#1e293b', light: '#ffffff' }
    })
  } catch (e) {
    console.error('QR generate error', e)
  }
}

watch(() => props.show, async (val) => {
  if (val) {
    await nextTick()
    await generateQR()
  }
})

// Download PDF
const downloadPdf = async () => {
  if (!receiptRef.value) return
  generatingPdf.value = true
  try {
    const canvas = await html2canvas(receiptRef.value, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#ffffff',
      logging: false,
      removeContainer: true,
      imageTimeout: 15000,
    })
    const imgData = canvas.toDataURL('image/png')
    const pdfWidth = 80
    const pdfHeight = canvas.height * pdfWidth / canvas.width
    const pdf = new jsPDF({ unit: 'mm', format: [pdfWidth, pdfHeight] })
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight)
    const fileName = `struk-${props.transaction?.type || 'stock'}-${props.transaction?.transactionId || Date.now()}.pdf`
    pdf.save(fileName)
  } catch (e) {
    console.error('PDF generation error:', e)
    alert('Gagal membuat PDF. Coba gunakan tombol Print (Ctrl+P) sebagai alternatif.')
  } finally {
    generatingPdf.value = false
  }
}

const printReceipt = () => {
  window.print()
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
        v-if="show"
        class="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        @click.self="emit('close')"
      >
        <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full flex flex-col max-h-[90vh] overflow-y-auto">
          <!-- Header -->
          <div class="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h3 class="font-bold text-slate-800 text-sm">
              🧾 Struk Transaksi
            </h3>
            <button @click="emit('close')" class="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 transition">
              <X :size="18" />
            </button>
          </div>

          <!-- Receipt (printable area) -->
          <div ref="receiptRef" class="bg-white p-5 font-mono text-xs space-y-3">
            <!-- Shop Header -->
            <div class="text-center border-b border-dashed border-slate-300 pb-3">
              <p class="font-black text-sm text-slate-900">LILIK ELEKTRONIK</p>
              <p class="text-slate-500">Stock Management System</p>
              <p class="text-slate-400 text-[10px]">================================</p>
            </div>

            <!-- Type Badge -->
            <div class="text-center">
              <span
                class="inline-block px-4 py-1 rounded-full text-xs font-black"
                :class="isStockIn ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'"
              >
                {{ isStockIn ? '▼ STOCK IN (Barang Masuk)' : '▲ STOCK OUT (Barang Keluar)' }}
              </span>
            </div>

            <!-- Transaction Info -->
            <div class="space-y-1 border-t border-dashed border-slate-200 pt-2">
              <div class="flex justify-between gap-2">
                <span class="text-slate-500">ID Transaksi</span>
                <span class="font-bold text-slate-800 text-right">#{{ transaction?.transactionId || '-' }}</span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="text-slate-500">Tanggal</span>
                <span class="font-bold text-slate-800 text-right text-[10px]">{{ formatDt(transaction?.date) }}</span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="text-slate-500">Admin</span>
                <span class="font-bold text-slate-800 text-right">{{ transaction?.adminName || '-' }}</span>
              </div>
            </div>

            <!-- Product Info -->
            <div class="space-y-1 border-t border-dashed border-slate-200 pt-2">
              <p class="text-slate-500 font-bold uppercase text-[10px]">Detail Produk</p>
              <div class="flex justify-between gap-2">
                <span class="text-slate-500">Produk</span>
                <span class="font-bold text-slate-800 text-right">{{ transaction?.productName || '-' }}</span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="text-slate-500">Kode</span>
                <span class="font-bold text-slate-800">{{ transaction?.productCode || '-' }}</span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="text-slate-500">Brand</span>
                <span class="font-bold text-slate-800">{{ transaction?.brand || '-' }}</span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="text-slate-500">Kategori</span>
                <span class="font-bold text-slate-800">{{ transaction?.category || '-' }}</span>
              </div>
            </div>

            <!-- Price Info -->
            <div class="space-y-1 border-t border-dashed border-slate-200 pt-2">
              <p class="text-slate-500 font-bold uppercase text-[10px]">Detail Transaksi</p>
              <div class="flex justify-between gap-2">
                <span class="text-slate-500">Jumlah</span>
                <span class="font-black text-slate-900 text-sm">
                  {{ isStockIn ? '+' : '-' }}{{ transaction?.quantity }} {{ transaction?.unit || 'unit' }}
                </span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="text-slate-500">Harga Beli</span>
                <span class="font-bold text-slate-800">{{ formatRp(transaction?.purchasePrice) }}</span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="text-slate-500">Harga Jual</span>
                <span class="font-bold text-blue-700">{{ formatRp(transaction?.sellingPrice) }}</span>
              </div>
              <div v-if="transaction?.description" class="flex justify-between gap-2">
                <span class="text-slate-500">Keterangan</span>
                <span class="font-bold text-slate-800 text-right max-w-[55%]">{{ transaction?.description }}</span>
              </div>
            </div>

            <!-- QR Code -->
            <div class="border-t border-dashed border-slate-200 pt-3 flex flex-col items-center gap-1">
              <img v-if="qrDataUrl" :src="qrDataUrl" alt="QR Struk" class="w-24 h-24" crossorigin="anonymous" />
              <div v-else class="w-24 h-24 bg-slate-100 rounded flex items-center justify-center">
                <QrCode :size="32" class="text-slate-300" />
              </div>
              <p class="text-[9px] text-slate-400 text-center">Scan QR untuk info transaksi</p>
            </div>

            <!-- Footer -->
            <div class="border-t border-dashed border-slate-200 pt-2 text-center text-slate-400 text-[9px]">
              <p>Terima kasih telah menggunakan</p>
              <p class="font-bold">Lilik Elektronik Stock System</p>
              <p>{{ new Date().toLocaleDateString('id-ID') }}</p>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="px-5 pb-5 flex gap-2">
            <button
              @click="downloadPdf"
              :disabled="generatingPdf"
              class="flex-1 flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 transition"
            >
              <Download :size="16" />
              {{ generatingPdf ? 'Membuat PDF...' : 'Download PDF' }}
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
