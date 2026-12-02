/**
 * BUG-5 Fix Verification — ElectroStock
 *
 * Verifikasi bahwa fix BUG-5 (baris tabel riwayat stok bisa diklik untuk melihat detail)
 * sudah diterapkan dengan benar.
 *
 * BUG-5: Tidak ada cara untuk melihat detail lengkap transaksi stok dari tabel riwayat stok.
 *   Baris tabel tidak bisa diklik, dan komponen TransactionDetailModal belum diintegrasikan.
 *
 * Fix yang diverifikasi:
 *   1. StockHistory.vue — <tr> memiliki @click="openDetail(t)" (baris tabel bisa diklik)
 *   2. TransactionDetailModal.vue — file komponen ada dan memiliki field transaksi + tombol "Lihat Struk"
 *   3. StockHistory.vue — TransactionDetailModal di-import dan digunakan
 *   4. Tombol "Struk" di baris tabel menggunakan @click.stop agar tidak memicu row click
 */

import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync, existsSync } from 'fs'
import { resolve } from 'path'

describe('BUG-5 Fix Verification: Baris tabel StockHistory bisa diklik untuk melihat detail', () => {
  let stockHistoryContent

  beforeAll(() => {
    const filePath = resolve(__dirname, '../pages/stock/StockHistory.vue')
    stockHistoryContent = readFileSync(filePath, 'utf-8')
  })

  it('1. StockHistory.vue — <tr> baris data memiliki @click="openDetail" (baris bisa diklik)', () => {
    /**
     * Fix BUG-5: Setiap baris <tr> di tabel transaksi harus memiliki handler @click
     * yang membuka modal detail, sehingga pengguna bisa klik baris untuk lihat detail.
     *
     * Expected: PASS setelah fix diterapkan
     */
    const hasRowClick =
      stockHistoryContent.includes('@click="openDetail(t)"') ||
      stockHistoryContent.includes("@click=\"openDetail(t)\"") ||
      stockHistoryContent.includes('@click="openDetail')

    expect(
      hasRowClick,
      'BUG-5 FIX REQUIRED: <tr> di tabel transaksi harus memiliki @click="openDetail(t)" ' +
      'agar baris tabel bisa diklik untuk membuka modal detail transaksi.'
    ).toBe(true)
  })

  it('2. TransactionDetailModal.vue — file komponen ada di direktori components/common', () => {
    /**
     * Fix BUG-5: File TransactionDetailModal.vue harus sudah dibuat sebagai komponen
     * yang menampilkan detail lengkap sebuah transaksi stok.
     *
     * Expected: PASS setelah fix diterapkan
     */
    const modalPath = resolve(__dirname, '../components/common/TransactionDetailModal.vue')
    const fileExists = existsSync(modalPath)

    expect(
      fileExists,
      'BUG-5 FIX REQUIRED: File TransactionDetailModal.vue harus ada di ' +
      'src/components/common/TransactionDetailModal.vue'
    ).toBe(true)
  })

  it('3. TransactionDetailModal.vue — menampilkan field transaksi (product_name_snapshot, quantity, dll)', () => {
    /**
     * Fix BUG-5: Modal detail harus menampilkan informasi transaksi yang lengkap,
     * termasuk nama produk, kode, brand, jumlah, harga, dan keterangan.
     *
     * Expected: PASS setelah fix diterapkan
     */
    const modalPath = resolve(__dirname, '../components/common/TransactionDetailModal.vue')
    const modalContent = readFileSync(modalPath, 'utf-8')

    // Cek field-field penting yang harus ditampilkan
    const hasProductName = modalContent.includes('product_name_snapshot')
    const hasQuantity = modalContent.includes('quantity')
    const hasPurchasePrice =
      modalContent.includes('purchase_price') || modalContent.includes('Harga Beli')
    const hasSellingPrice =
      modalContent.includes('selling_price') || modalContent.includes('Harga Jual')

    expect(
      hasProductName,
      'BUG-5 FIX REQUIRED: TransactionDetailModal harus menampilkan product_name_snapshot.'
    ).toBe(true)

    expect(
      hasQuantity,
      'BUG-5 FIX REQUIRED: TransactionDetailModal harus menampilkan field quantity.'
    ).toBe(true)

    expect(
      hasPurchasePrice,
      'BUG-5 FIX REQUIRED: TransactionDetailModal harus menampilkan harga beli (purchase_price).'
    ).toBe(true)

    expect(
      hasSellingPrice,
      'BUG-5 FIX REQUIRED: TransactionDetailModal harus menampilkan harga jual (selling_price).'
    ).toBe(true)
  })

  it('4. TransactionDetailModal.vue — memiliki tombol "Lihat Struk" (emit view-receipt)', () => {
    /**
     * Fix BUG-5: Modal detail harus memiliki tombol untuk melihat struk/receipt,
     * yang men-emit event 'view-receipt' ke parent.
     *
     * Expected: PASS setelah fix diterapkan
     */
    const modalPath = resolve(__dirname, '../components/common/TransactionDetailModal.vue')
    const modalContent = readFileSync(modalPath, 'utf-8')

    const hasViewReceiptButton =
      modalContent.includes('view-receipt') ||
      modalContent.includes("emit('view-receipt'") ||
      modalContent.includes('Lihat Struk')

    expect(
      hasViewReceiptButton,
      'BUG-5 FIX REQUIRED: TransactionDetailModal harus memiliki tombol "Lihat Struk" ' +
      "yang men-emit event 'view-receipt' ke parent component."
    ).toBe(true)
  })

  it('5. StockHistory.vue — TransactionDetailModal sudah di-import', () => {
    /**
     * Fix BUG-5: StockHistory.vue harus mengimport TransactionDetailModal
     * agar komponen tersedia untuk digunakan di template.
     *
     * Expected: PASS setelah fix diterapkan
     */
    const hasImport = stockHistoryContent.includes('TransactionDetailModal')

    expect(
      hasImport,
      "BUG-5 FIX REQUIRED: StockHistory.vue harus mengimport TransactionDetailModal " +
      "dari components/common/TransactionDetailModal.vue."
    ).toBe(true)
  })

  it('6. StockHistory.vue — TransactionDetailModal digunakan di template dengan prop :show dan :transaction', () => {
    /**
     * Fix BUG-5: Komponen TransactionDetailModal harus dirender di template
     * StockHistory.vue dengan prop :show dan :transaction yang terhubung ke state reaktif.
     *
     * Expected: PASS setelah fix diterapkan
     */
    const hasComponentUsage =
      stockHistoryContent.includes('<TransactionDetailModal') ||
      stockHistoryContent.includes('<transaction-detail-modal')

    expect(
      hasComponentUsage,
      'BUG-5 FIX REQUIRED: <TransactionDetailModal> harus digunakan di template StockHistory.vue.'
    ).toBe(true)

    const hasShowProp =
      stockHistoryContent.includes(':show="showDetail"') ||
      stockHistoryContent.includes(':show="show')

    expect(
      hasShowProp,
      'BUG-5 FIX REQUIRED: <TransactionDetailModal> harus menerima prop :show yang terhubung ke state reaktif.'
    ).toBe(true)

    const hasTransactionProp =
      stockHistoryContent.includes(':transaction="selectedDetailTx"') ||
      stockHistoryContent.includes(':transaction="selected')

    expect(
      hasTransactionProp,
      'BUG-5 FIX REQUIRED: <TransactionDetailModal> harus menerima prop :transaction yang berisi data transaksi yang dipilih.'
    ).toBe(true)
  })

  it('7. StockHistory.vue — tombol "Struk" di baris tabel menggunakan @click.stop (mencegah event bubbling)', () => {
    /**
     * Fix BUG-5: Tombol "Struk" (Receipt) di dalam <tr> harus menggunakan @click.stop
     * agar klik tombol tidak memicu @click pada <tr> (openDetail), sehingga
     * pengguna bisa langsung buka struk tanpa membuka modal detail terlebih dahulu.
     *
     * Expected: PASS setelah fix diterapkan
     */
    const hasClickStop =
      stockHistoryContent.includes('@click.stop="openReceipt') ||
      stockHistoryContent.includes('@click.stop="openReceipt(t)"')

    expect(
      hasClickStop,
      'BUG-5 FIX REQUIRED: Tombol "Struk" harus menggunakan @click.stop="openReceipt(t)" ' +
      'agar klik tombol tidak memicu event @click pada baris <tr> (openDetail).'
    ).toBe(true)
  })
})
