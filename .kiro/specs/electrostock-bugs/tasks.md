# Implementation Plan

## Overview

Rencana implementasi ini mengikuti metodologi exploratory bugfix: tulis exploration tests terlebih dahulu untuk membuktikan bug ada (akan FAIL), tulis preservation tests untuk mendokumentasikan baseline (akan PASS), lalu implementasi fix per bug sesuai urutan prioritas, dan verifikasi semua tests pass di akhir.

Urutan prioritas: BUG-1 & BUG-2 (Dockerfile + entrypoint.sh) → BUG-3 (VITE_API_URL) → BUG-7 (Profile cache) → BUG-4 (Tooltip keterangan) → BUG-5 (TransactionDetailModal) → BUG-6 (CORS html2canvas PDF).

## Task Dependency Graph

```json
{
  "waves": [
    { "wave": 1, "tasks": ["1", "2"] },
    { "wave": 2, "tasks": ["3", "4", "5", "6", "7"] },
    { "wave": 3, "tasks": ["8"] },
    { "wave": 4, "tasks": ["9"] }
  ]
}
```

Task 1 dan 2 berjalan paralel di wave 1. Task 3–7 dapat dimulai setelah task 1 & 2 selesai. Task 8 (BUG-6) di wave 3 karena bergantung pada task 7 (BUG-5) yang menambah `TransactionDetailModal` yang membuka `ReceiptModal`. Task 9 menunggu semua task selesai.

## Tasks

- [x] 1. Write bug condition exploration tests (BUG-1, BUG-2, BUG-3, BUG-7)
  - **Property 1: Bug Condition** - Production Deploy & Profile Cache Bug
  - **CRITICAL**: Write these tests BEFORE implementing any fix — failure confirms the bugs exist
  - **DO NOT attempt to fix the tests or the code when they fail**
  - **NOTE**: These tests encode expected behavior — they validate the fix when they pass after implementation
  - **GOAL**: Surface counterexamples demonstrating each bug exists
  - **Scoped PBT Approach**: For deterministic bugs, scope the property to concrete failing cases
  - BUG-1: Test `isBugCondition_BUG1(input)` where `input.env.APP_KEY` is null/empty OR `input.dbState.usersTableCount = 0` → assert login fails; from Bug Condition BUG-1 in design
  - BUG-2: Test `isBugCondition_BUG2(input)` where `input.symlinkExists = false` OR `input.dirExists = false` → assert upload returns filesystem error; from Bug Condition BUG-2 in design
  - BUG-3: Test `isBugCondition_BUG3(input)` where `VITE_API_URL` produces double `/api/api/` prefix → assert POST to `/profile` returns 404; from Bug Condition BUG-3 in design
  - BUG-7: Test `isBugCondition_BUG7(input)` where `input.userInStore` is non-null and `input.forceRefresh = false` → assert `getMe()` is still called (network request count > 0); from Bug Condition BUG-7 in design
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests FAIL (this is correct — it proves the bugs exist)
  - Document counterexamples found:
    - BUG-1: `deployContainer(APP_KEY=null)` → `loginAdmin()` returns "Email atau password salah"
    - BUG-2: `uploadProductPhoto(symlink=false)` → returns "Unable to create a directory"
    - BUG-3: `postProfile(VITE_API_URL='https://host/api/api/')` → HTTP 404
    - BUG-7: `mountProfileVue(user={id:1,name:'Admin'}, force=false)` → `apiCallCount = 1` (should be 0)
  - Mark task complete when tests are written, run, and failures are documented
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 3.1, 3.2, 7.1, 7.2_

- [x] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Existing Behavior Unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - Observe: `logout()` on UNFIXED code → token removed from DB, auth state cleared
  - Observe: `addProduct(image=null)` on UNFIXED code → product saved with `image = null`, no error
  - Observe: `updateProduct(keepExistingPhoto=true)` on UNFIXED code → existing photo not deleted
  - Observe: `createTransaction(type='IN')` on UNFIXED code → snapshot recorded, stock updated atomically
  - Observe: `filterStockHistory({search:'', category:'', brand:'', type:''})` on UNFIXED code → all rows returned
  - Observe: `changePassword(currentPassword='correct')` on UNFIXED code → password updated, 200 response
  - Observe: `clickRefreshProfil()` on UNFIXED code → `getMe()` called, network request made
  - Observe: `closeReceiptModal()` on UNFIXED code → table state unchanged
  - Write property-based tests: for all inputs where `NOT isBugCondition(input)`, fixed behavior must equal original behavior (from Preservation Requirements in design)
  - Verify tests PASS on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

- [x] 3. Fix BUG-1 & BUG-2: Dockerfile + entrypoint.sh (backend production deploy)

  - [x] 3.1 Buat file `backend/entrypoint.sh`
    - Tambahkan perintah `php artisan migrate --force`
    - Tambahkan perintah `php artisan db:seed --force`
    - Tambahkan perintah `php artisan storage:link --force` (juga menangani BUG-2)
    - Tambahkan `exec frankenphp php-server -r public/ --listen 0.0.0.0:${PORT:-10000}` sebagai perintah terakhir
    - Gunakan `exec` agar process server menjadi PID 1 (graceful shutdown)
    - _Bug_Condition: isBugCondition_BUG1(env.APP_KEY=null OR dbState.usersTableCount=0) from design_
    - _Expected_Behavior: loginSucceeds=true, migrate+seed berjalan saat container start_
    - _Preservation: API behavior tidak berubah setelah fix_
    - _Requirements: 1.1, 1.2, 1.3_

  - [x] 3.2 Update `backend/Dockerfile` untuk menggunakan entrypoint
    - Tambahkan `storage/app/public/products` dan `storage/app/public/avatars` ke perintah `RUN mkdir -p` yang sudah ada
    - Pastikan direktori baru ikut terkena `chmod -R 775`
    - Ganti `CMD` menjadi `ENTRYPOINT ["sh", "/app/entrypoint.sh"]`
    - Copy `entrypoint.sh` ke dalam image: `COPY entrypoint.sh /app/entrypoint.sh`
    - Tambahkan `RUN chmod +x /app/entrypoint.sh`
    - _Bug_Condition: isBugCondition_BUG2(symlinkExists=false OR dirExists=false) from design_
    - _Expected_Behavior: uploadSucceeds=true, symlinkExists=true, dirExists=true_
    - _Preservation: Upload avatar valid (JPG/PNG/WEBP, maks 2MB) tetap berhasil_
    - _Requirements: 2.1, 2.2, 2.3_

  - [x] 3.3 Verify bug condition exploration test sekarang pass (BUG-1 & BUG-2)
    - **Property 1: Expected Behavior** - Production Deploy Berhasil
    - **IMPORTANT**: Re-run test yang SAMA dari task 1 — jangan tulis test baru
    - Run test BUG-1 dan BUG-2 dari task 1 pada kode yang sudah diperbaiki
    - **EXPECTED OUTCOME**: Tests PASS (konfirmasi bug BUG-1 & BUG-2 sudah diperbaiki)
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3_

  - [x] 3.4 Verify preservation tests masih pass (BUG-1 & BUG-2)
    - **Property 2: Preservation** - API Behavior Unchanged
    - **IMPORTANT**: Re-run test yang SAMA dari task 2 — jangan tulis test baru
    - Run preservation tests dari task 2 pada kode yang sudah diperbaiki
    - **EXPECTED OUTCOME**: Tests PASS (tidak ada regresi)
    - Konfirmasi: logout, tambah produk tanpa foto, upload avatar valid tetap bekerja

- [x] 4. Fix BUG-3: VITE_API_URL (profile route 404)

  - [x] 4.1 Perbaiki konfigurasi `VITE_API_URL` di frontend
    - Periksa file `frontend/.env` dan `frontend/.env.production`
    - Hapus atau perbaiki baris yang berisi double prefix: `# VITE_API_URL=https://elektro-stock.vercel.app/api/api/`
    - Set nilai yang benar: `VITE_API_URL=https://[host]/api/` (satu prefix `/api/` saja)
    - Tambahkan komentar dokumentasi bahwa URL tidak boleh berakhir dengan double `/api/api/`
    - Verifikasi `authService.js` menggunakan path relatif (`/profile`, `/login`) sehingga base URL cukup `/api/`
    - _Bug_Condition: isBugCondition_BUG3(VITE_API_URL contains '/api/api/') from design_
    - _Expected_Behavior: POST /api/profile returns 200 with updated user data_
    - _Preservation: Semua endpoint lain (login, logout, produk, stok) tetap dapat diakses_
    - _Requirements: 3.1, 3.2_

  - [x] 4.2 Verify bug condition exploration test sekarang pass (BUG-3)
    - **Property 1: Expected Behavior** - Profile Endpoint Ditemukan
    - **IMPORTANT**: Re-run test yang SAMA dari task 1 — jangan tulis test baru
    - Run test BUG-3 dari task 1 pada kode yang sudah diperbaiki
    - **EXPECTED OUTCOME**: Test PASS (konfirmasi POST /api/profile mengembalikan 200)
    - _Requirements: 3.1, 3.2_

  - [x] 4.3 Verify preservation tests masih pass (BUG-3)
    - **Property 2: Preservation** - Endpoint Lain Tidak Terdampak
    - **IMPORTANT**: Re-run test yang SAMA dari task 2 — jangan tulis test baru
    - Run preservation tests dari task 2 pada kode yang sudah diperbaiki
    - **EXPECTED OUTCOME**: Tests PASS (tidak ada regresi pada endpoint lain)

- [x] 5. Fix BUG-7: Profile.vue cache check

  - [x] 5.1 Tambahkan cache check di `onMounted` pada `Profile.vue`
    - Buka `frontend/src/pages/profile/Profile.vue`
    - Import `user` dari auth store jika belum di-import
    - Ubah `onMounted(() => { loadUserData() })` menjadi conditional:
      - Jika `user.value` sudah ada: isi form dari store (`profileForm.name`, `profileForm.email`, `profileForm.phone`, `profileForm.role`, `profileForm.address`, `avatarPreview`) tanpa API call
      - Jika `user.value` adalah null: panggil `loadUserData()` untuk fetch dari server
    - Pastikan tombol "Refresh Profil" tetap memanggil `loadUserData(true)` (force = true) tanpa perubahan
    - _Bug_Condition: isBugCondition_BUG7(userInStore≠null AND forceRefresh=false) from design_
    - _Expected_Behavior: apiCallCount=0, formFilledFromStore=true_
    - _Preservation: loadUserData(true) tetap memanggil getMe() (Requirements 3.7)_
    - _Requirements: 7.1, 7.2_

  - [x] 5.2 Verify bug condition exploration test sekarang pass (BUG-7)
    - **Property 1: Expected Behavior** - Profile Gunakan Cache
    - **IMPORTANT**: Re-run test yang SAMA dari task 1 — jangan tulis test baru
    - Run test BUG-7 dari task 1 pada kode yang sudah diperbaiki
    - Verifikasi `apiCallCount = 0` ketika `user.value` sudah ada di store
    - **EXPECTED OUTCOME**: Test PASS (konfirmasi tidak ada redundant API call)
    - _Requirements: 7.1, 7.2_

  - [x] 5.3 Verify preservation tests masih pass (BUG-7)
    - **Property 2: Preservation** - Refresh Button & Null User Behavior
    - **IMPORTANT**: Re-run test yang SAMA dari task 2 — jangan tulis test baru
    - Run preservation tests dari task 2 pada kode yang sudah diperbaiki
    - **EXPECTED OUTCOME**: Tests PASS — `loadUserData(true)` masih memanggil `getMe()`, null user masih fetch dari server

- [x] 6. Fix BUG-4: Tooltip pada kolom keterangan di StockHistory.vue

  - [x] 6.1 Tambahkan tooltip pada kolom keterangan di `StockHistory.vue`
    - Buka `frontend/src/pages/stock/StockHistory.vue`
    - Temukan `<td>` untuk kolom "Keterangan" yang menggunakan class `truncate`
    - Tambahkan atribut `:title="t.description || ''"` pada `<td>` tersebut
    - Pertimbangkan menambahkan `cursor-help` atau `cursor-default` ke class agar ada indikasi visual
    - Opsional: tambahkan tooltip Tailwind yang lebih polished menggunakan `group` pada `<tr>` dan elemen tooltip tersembunyi yang muncul dengan `group-hover:visible`
    - Pastikan class `truncate` dan `max-w-xs` tetap ada agar teks tetap terpotong secara visual
    - _Bug_Condition: isBugCondition_BUG4(descriptionLength > columnWidth AND hasTooltip=false) from design_
    - _Expected_Behavior: tooltipVisible on hover=true, tooltipText=row.description_
    - _Preservation: Filter logic (search, kategori, brand, tipe) tidak berubah (Requirements 3.5)_
    - _Requirements: 4.1, 4.2_

  - [x] 6.2 Verify bug condition exploration test sekarang pass (BUG-4)
    - **Property 1: Expected Behavior** - Keterangan Terbaca Sepenuhnya
    - **IMPORTANT**: Re-run test yang SAMA dari task 1 — jangan tulis test baru
    - Render `StockHistory.vue` dengan deskripsi panjang (> kolom width), hover ke kolom keterangan
    - **EXPECTED OUTCOME**: Test PASS — tooltip muncul dengan teks lengkap
    - _Requirements: 4.1, 4.2_

  - [x] 6.3 Verify preservation tests masih pass (BUG-4)
    - **Property 2: Preservation** - Filter Riwayat Tidak Terdampak
    - **IMPORTANT**: Re-run test yang SAMA dari task 2 — jangan tulis test baru
    - Run preservation tests dari task 2 pada kode yang sudah diperbaiki
    - **EXPECTED OUTCOME**: Tests PASS — semua kombinasi filter masih mengembalikan hasil yang benar

- [x] 7. Fix BUG-5: TransactionDetailModal component baru + integrasi ke StockHistory.vue

  - [x] 7.1 Buat komponen `TransactionDetailModal.vue`
    - Buat file baru `frontend/src/components/common/TransactionDetailModal.vue`
    - Props: `transaction` (object dengan semua field snapshot), `show` (boolean)
    - Emits: `close`, `view-receipt` (untuk trigger ReceiptModal dari parent)
    - Tampilkan seluruh field transaksi: tipe (IN/OUT badge), nomor/ID transaksi, kode produk, nama produk, brand, kategori, harga beli, harga jual, qty, unit, keterangan, tanggal, nama admin
    - Tambahkan tombol "Lihat Struk" yang emit event `view-receipt` dengan data transaksi
    - Tambahkan tombol "Tutup" yang emit event `close`
    - Gunakan styling Tailwind yang konsisten dengan komponen modal lain di aplikasi
    - _Bug_Condition: isBugCondition_BUG5(rowClickHandler=null OR rowClickHandler does not open detailModal) from design_
    - _Expected_Behavior: modalVisible=true, modalContains(allTransactionFields)=true_
    - _Preservation: ReceiptModal behavior tidak berubah (Requirements 3.9)_
    - _Requirements: 5.1, 5.2_

  - [x] 7.2 Integrasikan `TransactionDetailModal` ke `StockHistory.vue`
    - Import dan registrasi `TransactionDetailModal` di `StockHistory.vue`
    - Tambahkan state: `showDetail = ref(false)`, `selectedDetailTx = ref(null)`
    - Tambahkan fungsi `openDetail(t)` yang set `selectedDetailTx.value = t` dan `showDetail.value = true`
    - Tambahkan `@click="openDetail(t)"` pada tag `<tr>` di tabel — setiap baris menjadi clickable
    - Tambahkan class `cursor-pointer hover:bg-gray-50` pada `<tr>` untuk indikasi visual
    - Tambahkan `<TransactionDetailModal>` di template dengan binding `:show="showDetail"`, `:transaction="selectedDetailTx"`, `@close="showDetail = false"`, `@view-receipt="openReceiptFromDetail"`
    - Implementasi `openReceiptFromDetail(tx)` yang membuka ReceiptModal dengan data yang sesuai
    - Pastikan klik tombol "Struk" yang sudah ada di baris tabel tidak conflict dengan `@click` baris (gunakan `@click.stop` pada tombol Struk)
    - _Requirements: 5.1, 5.2_

  - [x] 7.3 Verify bug condition exploration test sekarang pass (BUG-5)
    - **Property 1: Expected Behavior** - Modal Detail Tersedia
    - **IMPORTANT**: Re-run test yang SAMA dari task 1 — jangan tulis test baru
    - Klik baris transaksi di `StockHistory.vue` yang sudah diperbaiki
    - **EXPECTED OUTCOME**: Test PASS — modal muncul dengan semua field transaksi dan tombol "Lihat Struk"
    - _Requirements: 5.1, 5.2_

  - [x] 7.4 Verify preservation tests masih pass (BUG-5)
    - **Property 2: Preservation** - ReceiptModal & Filter Tidak Terdampak
    - **IMPORTANT**: Re-run test yang SAMA dari task 2 — jangan tulis test baru
    - Run preservation tests dari task 2 pada kode yang sudah diperbaiki
    - **EXPECTED OUTCOME**: Tests PASS — menutup modal tidak mengubah state filter tabel, tombol "Struk" per baris masih berfungsi

- [x] 8. Fix BUG-6: CORS html2canvas di ReceiptModal.vue + PDF download

  - [x] 8.1 Perbaiki CORS handling di `ReceiptModal.vue` untuk html2canvas
    - Buka `frontend/src/components/common/ReceiptModal.vue`
    - Pastikan pemanggilan `html2canvas` menggunakan opsi `{ useCORS: true, allowTaint: false }`
    - Tambahkan `crossorigin="anonymous"` attribute pada semua `<img>` yang di-render di dalam receipt (terutama avatar user)
    - Tambahkan handler `@error` pada `<img>` avatar untuk mengganti dengan placeholder jika gambar gagal di-load oleh html2canvas
    - Jika avatar menggunakan URL dari storage backend, pertimbangkan konversi ke base64 data URI sebelum render ke canvas untuk menghindari CORS sepenuhnya
    - Verifikasi library `jsPDF` dan `html2canvas` sudah ter-install di `package.json`
    - _Bug_Condition: isBugCondition_BUG6(html2canvasError=true OR jsPDFLoaded=false OR crossOriginResources=true AND useCORS=false) from design_
    - _Expected_Behavior: PDF file berhasil di-generate dan tersimpan ke perangkat user_
    - _Preservation: Menutup ReceiptModal tidak mengubah state tabel riwayat stok (Requirements 3.9)_
    - _Requirements: 6.1, 6.2_

  - [x] 8.2 Pastikan CORS header tersedia untuk storage assets di backend
    - Periksa `backend/config/cors.php` atau middleware CORS di Laravel
    - Tambahkan path `/storage/*` ke daftar allowed origins jika belum ada
    - Pastikan header `Access-Control-Allow-Origin` dikirim untuk request ke file storage
    - _Requirements: 6.1, 6.2_

  - [x] 8.3 Verify bug condition exploration test sekarang pass (BUG-6)
    - **Property 1: Expected Behavior** - PDF Download Berfungsi
    - **IMPORTANT**: Re-run test yang SAMA dari task 1 (jika ada) — atau test manual
    - Buka ReceiptModal dengan gambar avatar cross-origin, klik "Download PDF"
    - **EXPECTED OUTCOME**: Test PASS — PDF ter-generate tanpa error CORS, file tersimpan ke perangkat
    - _Requirements: 6.1, 6.2_

  - [x] 8.4 Verify preservation tests masih pass (BUG-6)
    - **Property 2: Preservation** - ReceiptModal State & Close Behavior
    - **IMPORTANT**: Re-run test yang SAMA dari task 2 — jangan tulis test baru
    - Run preservation tests dari task 2 pada kode yang sudah diperbaiki
    - **EXPECTED OUTCOME**: Tests PASS — menutup ReceiptModal tetap tidak mengubah state tabel

- [x] 9. Checkpoint — Pastikan semua tests pass
  - Re-run semua exploration tests (Property 1) dari task 1 → semua harus PASS setelah fix
  - Re-run semua preservation tests (Property 2) dari task 2 → semua harus tetap PASS
  - Lakukan end-to-end smoke test secara manual:
    - Build Docker image → jalankan container → login berhasil → upload foto produk berhasil
    - Buka halaman profil (cek 1 API call) → navigasi → kembali ke profil (cek 0 API call) → klik Refresh (cek 1 API call)
    - Buka riwayat stok → hover kolom keterangan panjang → tooltip muncul
    - Klik baris transaksi → modal detail muncul → klik "Lihat Struk" → ReceiptModal muncul → klik "Download PDF" → PDF terunduh
    - Logout → login ulang → semua fitur masih bekerja
  - Pastikan tidak ada console error di browser
  - Tanyakan kepada user jika ada pertanyaan atau ketidakjelasan sebelum menganggap selesai

## Notes

- Semua exploration tests (task 1) **harus FAIL** pada unfixed code — kegagalan ini membuktikan bug ada. Jangan fix code ketika test gagal di tahap ini.
- Semua preservation tests (task 2) **harus PASS** pada unfixed code — kelulusan ini mendokumentasikan baseline behavior yang harus dijaga.
- Setiap sub-task fix menyertakan annotation `_Bug_Condition_`, `_Expected_Behavior_`, `_Preservation_`, dan `_Requirements_` yang merujuk ke spec di `design.md`.
- Untuk BUG-6, jika `html2canvas` tidak dapat di-test secara otomatis (karena ketergantungan browser rendering), test manual yang terdokumentasi sudah cukup.
- `APP_KEY` di environment production **wajib di-set manual** di platform deployment (Render/Railway/Fly.io) — tidak dapat di-automate dari Dockerfile karena alasan keamanan.
- Tombol "Struk" yang ada di baris tabel `StockHistory.vue` harus menggunakan `@click.stop` setelah fix BUG-5 untuk mencegah event bubble ke `@click` baris.
