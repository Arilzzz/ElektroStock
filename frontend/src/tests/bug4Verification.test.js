/**
 * BUG-4 Fix Verification — ElectroStock
 *
 * Verifikasi bahwa fix BUG-4 (tooltip pada kolom keterangan StockHistory.vue) sudah diterapkan.
 * Test-test ini diharapkan PASS setelah fix diterapkan.
 *
 * BUG-4: Kolom "Keterangan" di tabel riwayat stok tidak memiliki tooltip,
 *   sehingga teks yang terpotong (truncate) tidak dapat dibaca sepenuhnya.
 *
 * Fix yang diverifikasi:
 *   - Kolom keterangan memiliki `:title` attribute untuk tooltip native browser
 *   - Class `truncate` tetap ada agar teks panjang tetap terpotong secara visual
 */

import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

describe('BUG-4 Fix Verification: Tooltip pada kolom keterangan StockHistory.vue', () => {
  let stockHistoryContent

  beforeAll(() => {
    const filePath = resolve(__dirname, '../pages/stock/StockHistory.vue')
    stockHistoryContent = readFileSync(filePath, 'utf-8')
  })

  it('Kolom keterangan memiliki :title attribute (tooltip)', () => {
    /**
     * Fix BUG-4: <td> kolom keterangan harus memiliki :title="t.description || ''"
     * agar teks penuh bisa dibaca saat hover (native browser tooltip).
     *
     * Expected: PASS setelah fix diterapkan
     */
    const hasTitleAttribute =
      stockHistoryContent.includes(':title="t.description') ||
      stockHistoryContent.includes(":title=\"t.description || ''\"") ||
      stockHistoryContent.includes(':title="t.description || \'\'"')

    expect(
      hasTitleAttribute,
      'BUG-4 FIX REQUIRED: Kolom keterangan harus memiliki atribut :title="t.description || \'\'" ' +
      'agar tooltip muncul saat hover pada teks yang terpotong.'
    ).toBe(true)
  })

  it('Kolom keterangan masih memiliki class truncate', () => {
    /**
     * Preservation: class `truncate` harus tetap ada agar teks panjang
     * tidak merusak layout tabel — teks tetap terpotong secara visual,
     * tooltip memberikan akses ke teks penuh.
     *
     * Expected: PASS (class truncate dipertahankan setelah fix)
     */
    const hasTruncateClass = stockHistoryContent.includes('truncate')

    expect(
      hasTruncateClass,
      'PRESERVATION FAILED: Class "truncate" harus tetap ada pada kolom keterangan ' +
      'agar teks panjang tidak merusak layout tabel.'
    ).toBe(true)
  })

  it('Kolom keterangan menggunakan kombinasi truncate + title untuk UX yang lengkap', () => {
    /**
     * Verifikasi kombinasi lengkap: td yang sama mengandung baik class truncate
     * maupun atribut :title — keduanya diperlukan agar UX berjalan dengan baik.
     *
     * Expected: PASS setelah fix diterapkan
     */
    // Cari bagian kode yang berkaitan dengan kolom keterangan/description
    const descriptionTdMatch = stockHistoryContent.match(
      /<td[\s\S]{0,300}description[\s\S]{0,300}<\/td>/
    )

    expect(
      descriptionTdMatch,
      'Tidak ditemukan elemen <td> yang mengandung "description" di StockHistory.vue'
    ).not.toBeNull()

    const descriptionTd = descriptionTdMatch[0]

    const hasTitleInDescTd =
      descriptionTd.includes(':title') ||
      descriptionTd.includes('title=')

    const hasTruncateInDescTd = descriptionTd.includes('truncate')

    expect(
      hasTitleInDescTd,
      `BUG-4 FIX NOT FOUND: <td> kolom keterangan tidak memiliki atribut :title.\n` +
      `Konten <td> yang ditemukan: ${descriptionTd.substring(0, 200)}`
    ).toBe(true)

    expect(
      hasTruncateInDescTd,
      `PRESERVATION FAILED: <td> kolom keterangan tidak lagi memiliki class "truncate".\n` +
      `Konten <td> yang ditemukan: ${descriptionTd.substring(0, 200)}`
    ).toBe(true)
  })
})
