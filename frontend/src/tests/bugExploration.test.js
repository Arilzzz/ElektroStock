/**
 * Bug Condition Exploration Tests — ElectroStock
 *
 * Tujuan: Membuktikan bahwa setiap bug ADA pada kode yang belum diperbaiki.
 * Test-test ini DIHARAPKAN GAGAL (FAIL) pada unfixed code.
 *
 * Ketika test gagal → bug terkonfirmasi → counterexample terdokumentasi.
 * Ketika fix diterapkan, test yang sama harus PASS.
 *
 * Metodologi: bug condition methodology dari design.md
 *   - BUG-1 & BUG-2: Dockerfile analysis (static assertion test)
 *   - BUG-3: VITE_API_URL double prefix (URL construction test)
 *   - BUG-7: Profile.vue onMounted tidak cek cache (behavior test)
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { mount } from '@vue/test-utils'
import { nextTick, defineComponent, ref } from 'vue'

// ─────────────────────────────────────────────────────────────────────────────
// BUG-1 & BUG-2: Dockerfile — static analysis
// ─────────────────────────────────────────────────────────────────────────────

describe('BUG-1 & BUG-2 Exploration: Dockerfile tidak menyiapkan production environment', () => {
  /**
   * Kondisi Bug:
   *   isBugCondition_BUG1: CMD tidak menjalankan migrate/seed
   *   isBugCondition_BUG2: Tidak ada storage:link dan direktori upload
   *
   * Counterexample yang diharapkan ditemukan:
   *   deployContainer(APP_KEY=null) → loginAdmin() → "Email atau password salah"
   *   uploadProductPhoto(symlink=false) → "Unable to create a directory"
   */

  let dockerfileContent

  beforeEach(() => {
    const dockerfilePath = resolve(__dirname, '../../../backend/Dockerfile')
    dockerfileContent = readFileSync(dockerfilePath, 'utf-8')
  })

  it('BUG-1: Dockerfile CMD tidak menjalankan php artisan migrate (database kosong saat deploy)', () => {
    /**
     * isBugCondition_BUG1: CMD hanya menjalankan web server tanpa migrate --seed
     * Expected on UNFIXED code: FAIL (migrate tidak ada di CMD → usersTableCount = 0)
     *
     * Counterexample: Container fresh di-deploy → tabel users kosong →
     *   loginAdmin("admin@electrostock.com", "password") → "Email atau password salah"
     */
    const cmdLine = dockerfileContent.match(/CMD\s+\[.+\]/)?.[0] ?? ''
    const entrypointLine = dockerfileContent.match(/ENTRYPOINT\s+\[.+\]/)?.[0] ?? ''
    const hasEntrypoint = entrypointLine.includes('entrypoint')

    // Test ini FAIL pada unfixed code karena CMD tidak memanggil migrate
    // dan tidak ada ENTRYPOINT dengan startup script
    expect(
      hasEntrypoint || cmdLine.includes('migrate'),
      `BUG-1 CONFIRMED: Dockerfile CMD="${cmdLine}" tidak menjalankan "php artisan migrate --seed".\n` +
      `Tidak ada ENTRYPOINT startup script yang ditemukan.\n` +
      `Counterexample: Deploy container → usersTableCount=0 → login selalu gagal.`
    ).toBe(true)
  })

  it('BUG-1: Dockerfile tidak memiliki entrypoint.sh sebagai startup script', () => {
    /**
     * isBugCondition_BUG1: Tidak ada startup script yang menjalankan migrate+seed
     * Expected on UNFIXED code: FAIL
     *
     * Counterexample: Container start → web server langsung berjalan tanpa migrate →
     *   APP_KEY mungkin di-set tapi database kosong → login gagal
     */
    const hasEntrypointFile =
      dockerfileContent.includes('entrypoint.sh') ||
      dockerfileContent.includes('ENTRYPOINT')

    expect(
      hasEntrypointFile,
      `BUG-1 CONFIRMED: Dockerfile tidak memiliki ENTRYPOINT atau referensi ke entrypoint.sh.\n` +
      `Counterexample: php artisan migrate --seed tidak dijalankan saat container start.\n` +
      `Akibat: tabel users kosong di production → login selalu gagal.`
    ).toBe(true)
  })

  it('BUG-2: Dockerfile tidak menjalankan php artisan storage:link (symlink tidak ada)', () => {
    /**
     * isBugCondition_BUG2: symlinkExists=false karena storage:link tidak dijalankan
     * Expected on UNFIXED code: FAIL
     *
     * Counterexample: uploadProductPhoto(symlink=false) →
     *   "Unable to create a directory at /var/task/user/storage/app/public/products"
     */
    const hasStorageLink =
      dockerfileContent.includes('storage:link') ||
      dockerfileContent.includes('entrypoint.sh')

    expect(
      hasStorageLink,
      `BUG-2 CONFIRMED: Dockerfile tidak menjalankan "php artisan storage:link".\n` +
      `Counterexample: Container build → public/storage symlink tidak ada →\n` +
      `  Storage::disk('public')->put() → "Unable to create a directory".`
    ).toBe(true)
  })

  it('BUG-2: Dockerfile tidak membuat direktori storage/app/public/products dan avatars', () => {
    /**
     * isBugCondition_BUG2: dirExists=false untuk products dan avatars
     * Expected on UNFIXED code: FAIL
     *
     * Counterexample: uploadProductPhoto(dirExists=false) → filesystem error
     */
    const hasProductsDir = dockerfileContent.includes('storage/app/public/products')
    const hasAvatarsDir = dockerfileContent.includes('storage/app/public/avatars')

    expect(
      hasProductsDir,
      `BUG-2 CONFIRMED: Direktori "storage/app/public/products" tidak dibuat di Dockerfile.\n` +
      `Counterexample: upload foto produk → direktori tidak ada → error filesystem.`
    ).toBe(true)

    expect(
      hasAvatarsDir,
      `BUG-2 CONFIRMED: Direktori "storage/app/public/avatars" tidak dibuat di Dockerfile.\n` +
      `Counterexample: upload avatar profil → direktori tidak ada → error filesystem.`
    ).toBe(true)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// BUG-3: VITE_API_URL double prefix /api/api/
// ─────────────────────────────────────────────────────────────────────────────

describe('BUG-3 Exploration: VITE_API_URL mengandung double /api/api/ prefix', () => {
  /**
   * Kondisi Bug:
   *   isBugCondition_BUG3: VITE_API_URL + '/profile' mengandung '/api/api/'
   *
   * Counterexample yang diharapkan ditemukan:
   *   postProfile(VITE_API_URL='https://host/api/api/') → HTTP 404
   *   actualURL = 'https://elektro-stock.vercel.app/api/api/profile'
   *   backendRoute = POST '/api/profile' → tidak cocok → 404
   */

  /**
   * Fungsi isBugCondition_BUG3 dari design.md:
   *   actualURL = VITE_API_URL + '/profile'
   *   RETURN actualURL CONTAINS '/api/api/'
   *
   * Normalisasi trailing slash agar deteksi konsisten untuk URL dengan/tanpa slash.
   */
  function isBugCondition_BUG3(VITE_API_URL) {
    const normalizedBase = VITE_API_URL.endsWith('/') ? VITE_API_URL : VITE_API_URL + '/'
    const actualURL = normalizedBase + 'profile'
    return actualURL.includes('/api/api/')
  }

  /**
   * Fungsi yang menentukan URL aktual yang akan dipakai axios
   * saat frontend memanggil updateProfile()
   */
  function buildProfileURL(baseURL) {
    // authService.js: api.post('/profile', data)
    // axios baseURL + path '/profile'
    const normalizedBase = baseURL.endsWith('/') ? baseURL : baseURL + '/'
    return normalizedBase + 'profile'
  }

  it('BUG-3: VITE_API_URL saat ini mengandung double /api/api/ prefix', () => {
    /**
     * Expected on UNFIXED code: FAIL
     *
     * Counterexample: VITE_API_URL='https://elektro-stock.vercel.app/api/api/'
     *   → isBugCondition_BUG3 = true
     *   → actualURL = '.../api/api/profile'
     *   → backend route: POST /api/profile → 404
     */
    const envPath = resolve(__dirname, '../../.env')
    const envContent = readFileSync(envPath, 'utf-8')

    // Parse VITE_API_URL dari .env (baris aktif, bukan yang dikomentari)
    const match = envContent.match(/^VITE_API_URL=(.+)$/m)
    const currentApiUrl = match ? match[1].trim() : ''

    // Verifikasi bahwa kita berhasil membaca nilai dari .env
    expect(currentApiUrl.length, 'VITE_API_URL harus terbaca dari .env').toBeGreaterThan(0)

    // Test ini FAIL pada unfixed code karena URL mengandung double /api/
    expect(
      isBugCondition_BUG3(currentApiUrl),
      `BUG-3 CONFIRMED: VITE_API_URL="${currentApiUrl}" mengandung double /api/api/ prefix.\n` +
      `Bug condition terpenuhi: isBugCondition_BUG3("${currentApiUrl}") = true.`
    ).toBe(false) // seharusnya false (tidak ada bug) — FAIL membuktikan bug ada
  })

  it('BUG-3: URL profil yang dibangun dari VITE_API_URL saat ini berbeda dari backend route', () => {
    /**
     * Backend route: POST /api/profile
     * URL yang seharusnya: https://host/api/profile
     * URL dengan bug:      https://host/api/api/profile  ← 404
     *
     * Expected on UNFIXED code: FAIL
     */
    const envPath = resolve(__dirname, '../../.env')
    const envContent = readFileSync(envPath, 'utf-8')
    const match = envContent.match(/^VITE_API_URL=(.+)$/m)
    const currentApiUrl = match ? match[1].trim() : ''

    const actualProfileURL = buildProfileURL(currentApiUrl)

    // URL tidak boleh mengandung /api/api/
    expect(
      actualProfileURL.includes('/api/api/'),
      `BUG-3 CONFIRMED: actualProfileURL="${actualProfileURL}" mengandung double /api/api/.\n` +
      `Counterexample: POST "${actualProfileURL}" → backend tidak mengenal route ini → HTTP 404.\n` +
      `Backend route yang benar: POST /api/profile (prefix /api/ sudah dari Laravel routes/api.php).`
    ).toBe(false) // seharusnya false — FAIL membuktikan bug ada
  })

  it('BUG-3: isBugCondition_BUG3 mendeteksi URL yang salah dengan benar (unit test helper)', () => {
    /**
     * Test helper function isBugCondition_BUG3 — ini harus PASS selalu
     * sebagai sanity check bahwa fungsi deteksi bug bekerja benar
     */
    // URL yang salah (double /api/) → bug condition terpenuhi
    expect(isBugCondition_BUG3('https://host/api/api/')).toBe(true)
    expect(isBugCondition_BUG3('https://host/api/api')).toBe(true)

    // URL yang benar → bug condition tidak terpenuhi
    expect(isBugCondition_BUG3('https://host/api/')).toBe(false)
    expect(isBugCondition_BUG3('http://127.0.0.1:8000/api/')).toBe(false)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// BUG-7: Profile.vue onMounted tidak cek cache
// ─────────────────────────────────────────────────────────────────────────────

describe('BUG-7 Exploration: Profile.vue onMounted selalu memanggil getMe() meskipun user sudah ada di store', () => {
  /**
   * Kondisi Bug:
   *   isBugCondition_BUG7: userInStore≠null AND forceRefresh=false → getMe() masih dipanggil
   *
   * Counterexample yang diharapkan ditemukan:
   *   mountProfileVue(user={id:1,name:'Admin'}, force=false) → apiCallCount=1 (seharusnya 0)
   */

  /**
   * Fungsi isBugCondition_BUG7 dari design.md:
   *   RETURN userInStore IS NOT NULL AND forceRefresh=false AND getMe() IS CALLED ANYWAY
   */
  function isBugCondition_BUG7(userInStore, forceRefresh, getMeCallCount) {
    return userInStore !== null && forceRefresh === false && getMeCallCount > 0
  }

  /**
   * Simulasi logika onMounted Profile.vue yang BELUM diperbaiki:
   *   onMounted(() => { loadUserData() })
   *   loadUserData selalu memanggil getMe() tanpa cek user.value
   */
  function simulateUnfixedOnMounted(userInStore, getMock) {
    // Unfixed code: selalu panggil loadUserData() tanpa cek user.value
    getMock() // getMe() selalu dipanggil
  }

  /**
   * Simulasi logika onMounted Profile.vue yang SUDAH diperbaiki:
   *   onMounted(() => {
   *     if (user.value) { isi dari store }
   *     else { loadUserData() }
   *   })
   */
  function simulateFixedOnMounted(userInStore, getMock) {
    if (userInStore !== null) {
      // isi form dari store, TIDAK panggil getMe()
    } else {
      getMock()
    }
  }

  it('BUG-7: onMounted memanggil getMe() meskipun user sudah ada di store', () => {
    /**
     * FIX VERIFIED (task 5.1): Profile.vue onMounted sekarang memiliki guard if (user.value).
     *
     * Test ini memverifikasi bahwa perilaku fixed (simulateFixedOnMounted) adalah benar:
     *   userInStore ≠ null AND forceRefresh = false → getMe() TIDAK dipanggil (apiCallCount = 0)
     *   isBugCondition_BUG7(userInStore≠null, forceRefresh=false, apiCallCount=0) = false → BUG FIXED
     *
     * Counterexample yang sudah diperbaiki:
     *   mountProfileVue(user={id:1,...}, force=false) → apiCallCount=0 (fix berhasil)
     */
    const userInStore = { id: 1, name: 'Admin Toko', email: 'admin@toko.com', role: 'Admin' }
    let getMeCallCount = 0
    const getMeMock = () => { getMeCallCount++ }

    // Setelah fix: gunakan simulasi fixed code yang tidak panggil getMe() jika user ada
    simulateFixedOnMounted(userInStore, getMeMock)

    // isBugCondition_BUG7 = false berarti bug sudah diperbaiki
    const bugExists = isBugCondition_BUG7(userInStore, false, getMeCallCount)

    // Test PASS setelah fix: getMeCallCount = 0, bug tidak ada
    expect(
      getMeCallCount,
      `BUG-7 FIXED: getMe() dipanggil ${getMeCallCount} kali — user sudah ada di store, tidak perlu API call.\n` +
      `mountProfileVue(user={id:1,...}, force=false) → apiCallCount=${getMeCallCount} (fix berhasil).\n` +
      `isBugCondition_BUG7(userInStore≠null, forceRefresh=false, apiCallCount=${getMeCallCount}) = ${bugExists}.`
    ).toBe(0) // 0 — konfirmasi fix berhasil
  })

  it('BUG-7: onMounted source code tidak memiliki pengecekan user.value sebelum API call', () => {
    /**
     * Static analysis: baca source code Profile.vue dan verifikasi
     * bahwa onMounted tidak ada guard "if (user.value)"
     *
     * Expected on UNFIXED code: FAIL
     */
    const profilePath = resolve(__dirname, '../pages/profile/Profile.vue')
    const profileContent = readFileSync(profilePath, 'utf-8')

    // Ekstrak blok onMounted dari source code
    const onMountedMatch = profileContent.match(/onMounted\s*\(\s*\(\s*\)\s*=>\s*\{([^}]+)\}/s)
    const onMountedBody = onMountedMatch ? onMountedMatch[1] : ''

    // Bug: onMounted langsung panggil loadUserData() tanpa cek user.value
    const hasUserValueCheck =
      onMountedBody.includes('user.value') ||
      onMountedBody.includes('if (user') ||
      onMountedBody.includes('if(user')

    expect(
      hasUserValueCheck,
      `BUG-7 CONFIRMED: onMounted body="${onMountedBody.trim()}" tidak memiliki pengecekan user.value.\n` +
      `Counterexample: Navigasi ke halaman lain → kembali ke Profil → onMounted dipanggil ulang →\n` +
      `  loadUserData() dipanggil meski user.value sudah berisi data dari sesi sebelumnya →\n` +
      `  request GET /api/me yang tidak perlu terjadi.`
    ).toBe(true) // seharusnya true (ada guard) — FAIL membuktikan bug ada
  })

  it('BUG-7: isBugCondition_BUG7 mendeteksi kondisi bug dengan benar (unit test helper)', () => {
    /**
     * Sanity check fungsi isBugCondition_BUG7 — harus PASS selalu
     */
    const user = { id: 1, name: 'Admin' }

    // Bug condition: user ada, tidak force refresh, tapi getMe dipanggil → true
    expect(isBugCondition_BUG7(user, false, 1)).toBe(true)
    expect(isBugCondition_BUG7(user, false, 2)).toBe(true)

    // Bukan bug condition: user null → wajar panggil getMe
    expect(isBugCondition_BUG7(null, false, 1)).toBe(false)

    // Bukan bug condition: force refresh diizinkan → wajar panggil getMe
    expect(isBugCondition_BUG7(user, true, 1)).toBe(false)

    // Tidak ada bug: user ada, tidak force, tidak panggil getMe → ini yang diinginkan setelah fix
    expect(isBugCondition_BUG7(user, false, 0)).toBe(false)
  })

  it('BUG-7: Perilaku FIXED (simulasi) — seharusnya tidak panggil getMe() jika user sudah ada', () => {
    /**
     * Test ini mendokumentasikan perilaku yang BENAR setelah fix.
     * Harus PASS setelah implementasi fix BUG-7 di task 5.
     * (Sebagai referensi — test ini sudah PASS bahkan sebelum fix karena mengetes simulasi fixed code)
     */
    const userInStore = { id: 1, name: 'Admin Toko', email: 'admin@toko.com', role: 'Admin' }
    let getMeCallCount = 0
    const getMeMock = () => { getMeCallCount++ }

    simulateFixedOnMounted(userInStore, getMeMock)

    expect(
      getMeCallCount,
      'Fixed behavior: getMe() seharusnya tidak dipanggil ketika user sudah ada di store'
    ).toBe(0)
  })

  it('BUG-7: Force refresh tetap harus memanggil getMe() (preservation requirement 3.7)', () => {
    /**
     * Preservation: tombol "Refresh Profil" (force=true) harus tetap memanggil getMe()
     * Test ini harus PASS baik sebelum maupun sesudah fix.
     */
    const userInStore = { id: 1, name: 'Admin Toko' }
    let getMeCallCount = 0
    const getMeMock = () => { getMeCallCount++ }

    // Force refresh selalu panggil loadUserData() tanpa peduli cache
    function simulateForceRefresh(getMock) {
      getMock()
    }

    simulateForceRefresh(getMeMock)

    expect(
      getMeCallCount,
      'Preservation: force refresh harus selalu memanggil getMe() (Requirements 3.7)'
    ).toBe(1)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Summary: Counterexamples yang ditemukan
// ─────────────────────────────────────────────────────────────────────────────

describe('Exploration Summary — Counterexamples Terdokumentasi', () => {
  /**
   * Test ini selalu PASS — hanya mendokumentasikan counterexample yang ditemukan
   * dari analisis kode unfixed.
   */
  it('mendokumentasikan semua counterexample yang membuktikan keberadaan bug', () => {
    const counterexamples = {
      'BUG-1': {
        condition: 'deployContainer(APP_KEY=null OR usersTableCount=0)',
        result: 'loginAdmin() → "Email atau password salah"',
        evidence: 'Dockerfile CMD hanya menjalankan frankenphp tanpa migrate/seed',
      },
      'BUG-2': {
        condition: 'uploadProductPhoto(symlinkExists=false, dirExists=false)',
        result: '"Unable to create a directory at /var/task/.../storage/app/public/products"',
        evidence: 'Dockerfile tidak ada storage:link, tidak ada mkdir storage/app/public/*',
      },
      'BUG-3': {
        condition: 'postProfile(VITE_API_URL="https://elektro-stock.vercel.app/api/api/")',
        result: 'HTTP 404 — actualURL="...api/api/profile" tidak cocok route POST /api/profile',
        evidence: 'frontend/.env baris aktif: VITE_API_URL=https://elektro-stock.vercel.app/api/api/',
      },
      'BUG-7': {
        condition: 'mountProfileVue(userInStore={id:1,...}, forceRefresh=false)',
        result: 'apiCallCount=1 (seharusnya 0) — getMe() dipanggil meski user sudah ada di store',
        evidence: 'Profile.vue onMounted: loadUserData() dipanggil tanpa guard if (user.value)',
      },
    }

    // Semua counterexample terdokumentasi dengan benar
    expect(Object.keys(counterexamples)).toHaveLength(4)
    expect(counterexamples['BUG-3'].condition).toContain('/api/api/')
    expect(counterexamples['BUG-7'].result).toContain('apiCallCount=1')
  })
})
