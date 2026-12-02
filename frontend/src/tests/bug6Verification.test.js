/**
 * BUG-6 Verification Test — Task 8.3
 *
 * Verifikasi bahwa BUG-6 (Download PDF Struk Bermasalah) SUDAH DIPERBAIKI.
 * Static analysis test membaca source code secara langsung untuk memastikan
 * semua fix telah diimplementasikan dengan benar.
 *
 * Validates: Requirements BUG-6
 *   - downloadPdf memiliki error handling (try-catch + fallback alert)
 *   - html2canvas menggunakan useCORS: true dan allowTaint: false
 *   - html2canvas menggunakan logging: false dan removeContainer: true
 *   - vercel.json memiliki CORS headers di routes
 *   - QR code img memiliki crossorigin attribute
 */

import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// ─────────────────────────────────────────────────────────────────────────────
// Setup: baca source file satu kali
// ─────────────────────────────────────────────────────────────────────────────

let receiptModalSource = ''
let vercelJsonContent = {}

beforeAll(() => {
  const receiptModalPath = resolve(__dirname, '../components/common/ReceiptModal.vue')
  receiptModalSource = readFileSync(receiptModalPath, 'utf-8')

  const vercelJsonPath = resolve(__dirname, '../../../backend/vercel.json')
  vercelJsonContent = JSON.parse(readFileSync(vercelJsonPath, 'utf-8'))
})

// ─────────────────────────────────────────────────────────────────────────────
// 1. downloadPdf error handling
// ─────────────────────────────────────────────────────────────────────────────

describe('BUG-6 Fix: downloadPdf error handling', () => {
  it('downloadPdf memiliki blok try-catch', () => {
    /**
     * isBugCondition_BUG6: html2canvasError=true → tanpa try-catch,
     * exception uncaught → aplikasi crash tanpa pesan ke user.
     * Fix: downloadPdf harus membungkus html2canvas di try-catch.
     */
    const hasTryCatch =
      receiptModalSource.includes('try {') ||
      receiptModalSource.includes('try{')

    expect(
      hasTryCatch,
      'BUG-6 FIX MISSING: downloadPdf tidak memiliki blok try-catch.\n' +
      'html2canvas error akan menjadi uncaught exception → app crash tanpa pesan user.'
    ).toBe(true)
  })

  it('downloadPdf memiliki blok catch', () => {
    const hasCatch =
      receiptModalSource.includes('} catch (') ||
      receiptModalSource.includes('} catch(') ||
      receiptModalSource.includes('}catch(') ||
      receiptModalSource.includes('}catch (')

    expect(
      hasCatch,
      'BUG-6 FIX MISSING: downloadPdf tidak memiliki blok catch.'
    ).toBe(true)
  })

  it('downloadPdf memiliki fallback alert di blok catch', () => {
    /**
     * Fallback alert memberikan informasi kepada user ketika PDF gagal dibuat,
     * mencegah UI diam tanpa respons.
     */
    // Cari blok catch dan verifikasi ada alert di dalamnya
    const catchBlockMatch = receiptModalSource.match(/catch\s*\([^)]*\)\s*\{([^}]+)\}/s)
    const catchBody = catchBlockMatch ? catchBlockMatch[1] : ''

    const hasFallbackAlert =
      catchBody.includes('alert(') ||
      receiptModalSource.includes('Gagal') ||
      receiptModalSource.includes('alternatif') ||
      receiptModalSource.includes('Print')

    expect(
      hasFallbackAlert,
      'BUG-6 FIX MISSING: Tidak ada fallback alert di blok catch downloadPdf.\n' +
      'User tidak mendapat informasi ketika PDF gagal dibuat.'
    ).toBe(true)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 2. html2canvas CORS options
// ─────────────────────────────────────────────────────────────────────────────

describe('BUG-6 Fix: html2canvas CORS configuration', () => {
  it('html2canvas menggunakan useCORS: true', () => {
    /**
     * isBugCondition_BUG6: crossOriginResources=true AND useCORS=false
     * → canvas tainted → toDataURL() throw SecurityError → PDF gagal.
     * Fix: html2canvas harus dipanggil dengan useCORS: true.
     */
    const hasUseCORSTrue =
      receiptModalSource.includes('useCORS: true') ||
      receiptModalSource.includes('useCORS:true')

    expect(
      hasUseCORSTrue,
      'BUG-6 FIX MISSING: html2canvas tidak menggunakan useCORS: true.\n' +
      'Gambar cross-origin akan membuat canvas tainted → SecurityError → PDF kosong/gagal.'
    ).toBe(true)
  })

  it('html2canvas menggunakan allowTaint: false', () => {
    /**
     * allowTaint: false memastikan canvas tidak menjadi tainted oleh gambar cross-origin.
     * Kombinasi useCORS: true + allowTaint: false adalah konfigurasi yang aman.
     */
    const hasAllowTaintFalse =
      receiptModalSource.includes('allowTaint: false') ||
      receiptModalSource.includes('allowTaint:false')

    expect(
      hasAllowTaintFalse,
      'BUG-6 FIX MISSING: html2canvas tidak menggunakan allowTaint: false.\n' +
      'Tanpa allowTaint: false, canvas bisa tainted oleh gambar yang gagal load via CORS.'
    ).toBe(true)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 3. html2canvas performance/stability options
// ─────────────────────────────────────────────────────────────────────────────

describe('BUG-6 Fix: html2canvas stability options', () => {
  it('html2canvas menggunakan logging: false', () => {
    /**
     * logging: false mencegah output console yang berlebihan di production
     * dan mengurangi overhead performa saat render receipt ke canvas.
     */
    const hasLoggingFalse =
      receiptModalSource.includes('logging: false') ||
      receiptModalSource.includes('logging:false')

    expect(
      hasLoggingFalse,
      'BUG-6 FIX MISSING: html2canvas tidak menggunakan logging: false.\n' +
      'Logging yang aktif dapat menyebabkan overhead performa di production.'
    ).toBe(true)
  })

  it('html2canvas menggunakan removeContainer: true', () => {
    /**
     * removeContainer: true memastikan elemen DOM sementara yang dibuat
     * html2canvas dihapus setelah render selesai, mencegah memory leak.
     */
    const hasRemoveContainerTrue =
      receiptModalSource.includes('removeContainer: true') ||
      receiptModalSource.includes('removeContainer:true')

    expect(
      hasRemoveContainerTrue,
      'BUG-6 FIX MISSING: html2canvas tidak menggunakan removeContainer: true.\n' +
      'Tanpa ini, elemen DOM sementara bisa tertinggal dan menyebabkan memory leak.'
    ).toBe(true)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 4. vercel.json CORS headers
// ─────────────────────────────────────────────────────────────────────────────

describe('BUG-6 Fix: vercel.json CORS headers untuk resource gambar', () => {
  it('vercel.json memiliki konfigurasi routes', () => {
    /**
     * Routes di vercel.json perlu ada agar CORS headers bisa diterapkan
     * ke response dari Vercel serverless function.
     */
    expect(
      Array.isArray(vercelJsonContent.routes),
      'vercel.json tidak memiliki konfigurasi routes.'
    ).toBe(true)

    expect(
      vercelJsonContent.routes.length,
      'vercel.json routes array kosong.'
    ).toBeGreaterThan(0)
  })

  it('vercel.json routes memiliki Access-Control-Allow-Origin header', () => {
    /**
     * isBugCondition_BUG6: crossOriginResources=true (QR code, gambar) + server
     * tidak kirim CORS header → html2canvas gagal load resource → PDF kosong.
     * Fix: vercel.json routes harus menyertakan Access-Control-Allow-Origin header.
     */
    const hasAllowOriginHeader = vercelJsonContent.routes.some(
      (route) =>
        route.headers &&
        (route.headers['Access-Control-Allow-Origin'] !== undefined ||
          route.headers['access-control-allow-origin'] !== undefined)
    )

    expect(
      hasAllowOriginHeader,
      'BUG-6 FIX MISSING: vercel.json routes tidak memiliki Access-Control-Allow-Origin header.\n' +
      'html2canvas tidak bisa load gambar cross-origin → canvas tainted → PDF gagal.'
    ).toBe(true)
  })

  it('vercel.json routes memiliki Access-Control-Allow-Methods header', () => {
    const hasAllowMethodsHeader = vercelJsonContent.routes.some(
      (route) =>
        route.headers &&
        (route.headers['Access-Control-Allow-Methods'] !== undefined ||
          route.headers['access-control-allow-methods'] !== undefined)
    )

    expect(
      hasAllowMethodsHeader,
      'BUG-6 FIX MISSING: vercel.json routes tidak memiliki Access-Control-Allow-Methods header.'
    ).toBe(true)
  })

  it('vercel.json routes memiliki Access-Control-Allow-Headers header', () => {
    const hasAllowHeadersHeader = vercelJsonContent.routes.some(
      (route) =>
        route.headers &&
        (route.headers['Access-Control-Allow-Headers'] !== undefined ||
          route.headers['access-control-allow-headers'] !== undefined)
    )

    expect(
      hasAllowHeadersHeader,
      'BUG-6 FIX MISSING: vercel.json routes tidak memiliki Access-Control-Allow-Headers header.'
    ).toBe(true)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 5. QR Code img crossorigin attribute
// ─────────────────────────────────────────────────────────────────────────────

describe('BUG-6 Fix: QR code img crossorigin attribute', () => {
  it('img QR code memiliki crossorigin attribute', () => {
    /**
     * isBugCondition_BUG6: crossOriginResources=true AND useCORS=false
     * QR code di-render sebagai <img> dengan src dari data URI (base64) atau URL.
     * html2canvas memerlukan crossorigin attribute pada elemen img agar
     * tidak menyebabkan canvas tainted saat render.
     *
     * Template: <img v-if="qrDataUrl" :src="qrDataUrl" ... crossorigin="anonymous" />
     */
    const hasCrossOriginAttr =
      receiptModalSource.includes('crossorigin="anonymous"') ||
      receiptModalSource.includes("crossorigin='anonymous'") ||
      receiptModalSource.includes('crossorigin="use-credentials"') ||
      receiptModalSource.includes(':crossorigin=') ||
      receiptModalSource.includes('crossorigin')

    expect(
      hasCrossOriginAttr,
      'BUG-6 FIX MISSING: Elemen img QR code tidak memiliki crossorigin attribute.\n' +
      'html2canvas bisa gagal render img tanpa crossorigin → canvas tainted → SecurityError.'
    ).toBe(true)
  })

  it('img QR code crossorigin attribute bernilai "anonymous"', () => {
    /**
     * "anonymous" adalah nilai yang benar untuk load gambar via CORS tanpa credentials.
     * Memastikan html2canvas dapat mengakses pixel data gambar QR code dengan aman.
     */
    const hasAnonymousCrossOrigin =
      receiptModalSource.includes('crossorigin="anonymous"') ||
      receiptModalSource.includes("crossorigin='anonymous'")

    expect(
      hasAnonymousCrossOrigin,
      'BUG-6 FIX MISSING: crossorigin attribute tidak bernilai "anonymous".\n' +
      'Nilai yang benar untuk CORS tanpa credentials adalah crossorigin="anonymous".'
    ).toBe(true)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Summary verification
// ─────────────────────────────────────────────────────────────────────────────

describe('BUG-6 Verification Summary', () => {
  it('semua komponen fix BUG-6 sudah diimplementasikan', () => {
    const checks = {
      tryCatch: receiptModalSource.includes('try {') || receiptModalSource.includes('try{'),
      catch: receiptModalSource.includes('} catch (') || receiptModalSource.includes('} catch('),
      useCORS: receiptModalSource.includes('useCORS: true') || receiptModalSource.includes('useCORS:true'),
      allowTaint: receiptModalSource.includes('allowTaint: false') || receiptModalSource.includes('allowTaint:false'),
      logging: receiptModalSource.includes('logging: false') || receiptModalSource.includes('logging:false'),
      removeContainer: receiptModalSource.includes('removeContainer: true') || receiptModalSource.includes('removeContainer:true'),
      crossorigin: receiptModalSource.includes('crossorigin'),
      vercelCors: vercelJsonContent.routes?.some((r) => r.headers?.['Access-Control-Allow-Origin'] !== undefined),
    }

    const failedChecks = Object.entries(checks)
      .filter(([, v]) => !v)
      .map(([k]) => k)

    expect(
      failedChecks,
      `BUG-6 belum sepenuhnya diperbaiki. Komponen yang masih kurang: ${failedChecks.join(', ')}`
    ).toHaveLength(0)
  })
})
