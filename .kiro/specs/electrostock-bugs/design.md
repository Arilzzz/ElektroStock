# ElectroStock Bugfix Design

## Overview

Dokumen ini merinci desain perbaikan untuk tujuh bug di sistem ElectroStock (manajemen inventaris toko elektronik berbasis Vue.js + Laravel REST API). Tiga bug bersifat kritis di environment production — login gagal, upload foto gagal, dan route profil tidak ditemukan — sementara empat bug lainnya berada di lapisan UI/UX.

Strategi perbaikan mengikuti metodologi bug condition: setiap bug didefinisikan dengan kondisi C(X) yang memicu defect, perilaku P(result) yang diharapkan, dan verifikasi bahwa input di luar C(X) tidak terpengaruh.

---

## Glossary

- **Bug_Condition (C)**: Kondisi input atau state yang memicu bug
- **Property (P)**: Perilaku benar yang harus dipenuhi ketika C(X) terpenuhi
- **Preservation**: Perilaku existing yang tidak boleh berubah setelah perbaikan
- **APP_KEY**: Kunci enkripsi Laravel yang digunakan `Hash::check()` untuk memverifikasi password
- **storage:link**: Perintah Artisan yang membuat symlink `public/storage → storage/app/public`
- **VITE_API_URL**: Variabel environment frontend yang menentukan base URL axios
- **auth store**: Module `stores/auth.js` yang menyimpan token dan data user di memory + localStorage
- **isBugCondition(input)**: Fungsi pseudocode untuk mengidentifikasi apakah input memicu bug
- **expectedBehavior(result)**: Fungsi pseudocode untuk memverifikasi hasil yang benar

---

## Bug Details

### BUG-1: Login Gagal di Production

**Bug Condition**

Login gagal karena APP_KEY tidak ter-set di environment production (menyebabkan `Hash::check()` gagal) dan/atau database kosong karena `migrate --seed` tidak dijalankan saat deploy.

```
FUNCTION isBugCondition_BUG1(input)
  INPUT: input { env: EnvironmentConfig, dbState: DatabaseState }
  OUTPUT: boolean

  RETURN (input.env.APP_KEY IS NULL OR input.env.APP_KEY IS EMPTY)
         OR (input.dbState.usersTableCount = 0)
END FUNCTION
```

**Examples**

- Deploy ke Render/Railway tanpa set `APP_KEY` di environment vars → `Hash::check()` selalu false → login selalu gagal meski password benar
- Deploy tanpa jalankan `php artisan migrate --seed` → tabel `users` kosong → query `User::where('email', ...)` mengembalikan null → login gagal
- Dockerfile saat ini: `CMD` hanya menjalankan `frankenphp php-server` tanpa `php artisan migrate --seed` sebelumnya

---

### BUG-2: Upload Foto Produk Gagal di Production

**Bug Condition**

Upload gagal karena Dockerfile tidak membuat direktori `storage/app/public/products` maupun menjalankan `php artisan storage:link`, sehingga `Storage::disk('public')->put()` tidak dapat menulis file.

```
FUNCTION isBugCondition_BUG2(input)
  INPUT: input { symlinkExists: boolean, dirExists: boolean }
  OUTPUT: boolean

  RETURN (input.symlinkExists = false)
         OR (input.dirExists = false)
END FUNCTION
```

**Examples**

- Container baru di-build dari Dockerfile saat ini → `public/storage` symlink tidak ada → `Storage::disk('public')` lempar error "Unable to create a directory"
- Direktori `storage/app/public/products` tidak ada → upload foto produk gagal dengan error filesystem
- Direktori `storage/app/public/avatars` tidak ada → upload avatar profil gagal

---

### BUG-3: Route `/api/profile` Tidak Ditemukan

**Bug Condition**

Endpoint profil dapat ditemukan (route ada di `routes/api.php`), namun URL yang dipakai di production memiliki double prefix `/api/api/` akibat konfigurasi `VITE_API_URL` yang salah.

```
FUNCTION isBugCondition_BUG3(input)
  INPUT: input { VITE_API_URL: string }
  OUTPUT: boolean

  actualURL := VITE_API_URL + '/profile'
  RETURN actualURL CONTAINS '/api/api/'
         OR actualURL DOES NOT MATCH backendRoutePrefix
END FUNCTION
```

**Examples**

- `.env` production diset `VITE_API_URL=https://elektro-stock.vercel.app/api/api/` (double `/api/`) → request POST ke `/api/api/profile` → 404
- File `frontend/.env` sudah terkomit dengan baris `# VITE_API_URL=https://elektro-stock.vercel.app/api/api/` yang dikomentari; jika diaktifkan → double prefix
- Route di backend: `POST /api/profile` (prefix `/api` sudah dari `routes/api.php`); base URL seharusnya cukup `https://host/api/`

---

### BUG-4: Kolom Keterangan Terpotong Tanpa Tooltip

**Bug Condition**

Kolom "Keterangan" di tabel `StockHistory.vue` menggunakan class `truncate` tanpa atribut `title` atau komponen tooltip, sehingga teks panjang tidak bisa dibaca.

```
FUNCTION isBugCondition_BUG4(input)
  INPUT: input { descriptionLength: number, hasTooltip: boolean }
  OUTPUT: boolean

  RETURN input.descriptionLength > columnWidth
         AND input.hasTooltip = false
END FUNCTION
```

**Examples**

- Deskripsi "Pembelian stok dari supplier distributor Jakarta untuk persiapan hari raya" → terpotong di kolom → tidak ada cara membaca teks penuh
- Kode saat ini: `<td class="... max-w-xs truncate">{{ t.description || '-' }}</td>` — tidak ada `title` attribute
- Hover ke sel → tidak ada tooltip muncul

---

### BUG-5: Klik Baris Tidak Membuka Modal Detail

**Bug Condition**

Baris tabel di `StockHistory.vue` tidak memiliki event handler `@click`, sehingga klik baris tidak melakukan apapun. Hanya ada tombol "Struk" per baris yang membuka `ReceiptModal`.

```
FUNCTION isBugCondition_BUG5(input)
  INPUT: input { rowClickHandler: function | null }
  OUTPUT: boolean

  RETURN input.rowClickHandler IS NULL
         OR input.rowClickHandler DOES NOT open detailModal
END FUNCTION
```

**Examples**

- User klik baris transaksi → tidak ada respons visual → user bingung mencari detail transaksi
- Tombol "Struk" hanya menampilkan struk terformat, bukan detail field lengkap (kode produk, brand, kategori, semua harga snapshot)
- Tidak ada komponen `TransactionDetailModal` yang ada di codebase saat ini

---

### BUG-6: Download PDF Struk Belum Berfungsi

**Bug Condition**

Berdasarkan pembacaan kode `ReceiptModal.vue`, fitur download PDF **sudah diimplementasi** menggunakan `jsPDF` + `html2canvas` dengan tombol "Download PDF" yang terlihat. Bug ini kemungkinan terjadi pada environment tertentu (browser restriction, missing dependency, atau CORS saat `html2canvas` mencoba load external resources).

```
FUNCTION isBugCondition_BUG6(input)
  INPUT: input { html2canvasError: boolean, jsPDFLoaded: boolean, crossOriginResources: boolean }
  OUTPUT: boolean

  RETURN input.html2canvasError = true
         OR input.jsPDFLoaded = false
         OR (input.crossOriginResources = true AND useCORS = false)
END FUNCTION
```

**Examples**

- QR code atau gambar avatar di dalam receipt menggunakan URL cross-origin → `html2canvas` gagal render → PDF kosong atau error
- Library `jsPDF` atau `html2canvas` tidak ter-install dengan benar → `downloadPdf()` throw error
- Tombol "Download PDF" sudah ada di UI; jika berfungsi di local tapi tidak di production → kemungkinan masalah CORS pada resource gambar

---

### BUG-7: Halaman Profil Tidak Menggunakan Cache

**Bug Condition**

`Profile.vue` memanggil `loadUserData()` → `getMe()` di setiap `onMounted` tanpa memeriksa apakah data user sudah tersedia di auth store (`user.value`).

```
FUNCTION isBugCondition_BUG7(input)
  INPUT: input { userInStore: User | null, forceRefresh: boolean }
  OUTPUT: boolean

  RETURN input.userInStore IS NOT NULL
         AND input.forceRefresh = false
         AND getMe() IS CALLED ANYWAY
END FUNCTION
```

**Examples**

- User login → buka halaman Profil (API call pertama: OK) → navigasi ke halaman lain → kembali ke Profil → `onMounted` dipanggil ulang → `getMe()` dipanggil lagi meskipun `user.value` sudah ada di store
- Kode saat ini: `onMounted(() => { loadUserData() })` — tidak ada pengecekan `if (!user.value)`
- Tombol "Refresh Profil" sudah benar menggunakan `loadUserData(true)` (force = true); yang perlu difix hanya path `onMounted`

---

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Logout harus tetap menghapus token Sanctum dari database dan membersihkan state frontend
- Tambah produk tanpa foto harus tetap berhasil dengan `image = null`
- Update produk tanpa ganti foto tidak boleh menghapus foto yang ada
- Transaksi stok IN/OUT harus tetap mencatat snapshot dan update stok secara atomik
- Filter di halaman riwayat stok (search, kategori, brand, tipe) harus tetap bekerja
- Ganti password dengan `current_password` benar harus tetap berhasil
- Tombol "Refresh Profil" harus tetap memaksa API call `GET /api/me`
- Upload avatar valid (JPG/PNG/WEBP, maks 2MB) harus tetap berhasil
- Menutup `ReceiptModal` tidak boleh mengubah state tabel riwayat stok

**Scope:**

Semua input yang tidak termasuk dalam bug condition masing-masing tidak boleh terdampak perbaikan. Perbaikan Dockerfile (BUG-1, BUG-2) tidak boleh mengubah behavior API. Perbaikan tooltip (BUG-4) tidak boleh mengubah logic filter. Perbaikan cache (BUG-7) tidak boleh menghalangi tombol Refresh yang sudah ada.

---

## Hypothesized Root Cause

### BUG-1: Login Gagal di Production

1. **APP_KEY Tidak Ter-set**: Deployment ke cloud (Render, Railway, Fly.io) tidak otomatis menyalin `.env` lokal. Jika `APP_KEY` tidak di-set manual di environment variables platform, `Hash::check()` menggunakan key berbeda dari saat password di-hash di seed → selalu false.
2. **Database Kosong**: `CMD` di Dockerfile saat ini hanya menjalankan web server tanpa startup script yang menjalankan `php artisan migrate --seed`. Deploy ke container fresh → tabel `users` kosong.
3. **Startup Script Tidak Ada**: Tidak ada `entrypoint.sh` atau mekanisme lain yang memastikan migrasi dan seed berjalan sekali saat container pertama kali start.

### BUG-2: Upload Foto Gagal di Production

1. **`storage:link` Tidak Dijalankan**: Dockerfile tidak menyertakan `RUN php artisan storage:link` sehingga symlink `public/storage → storage/app/public` tidak terbuat di image.
2. **Direktori Target Tidak Ada**: `storage/app/public/products` dan `storage/app/public/avatars` tidak dibuat di Dockerfile. Laravel tidak membuat subdirektori secara otomatis saat upload.
3. **Direktori Hanya Sebagian**: `RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache` sudah ada, tapi `storage/app/public` dan subdirektorinya tidak termasuk.

### BUG-3: Route Profil Tidak Ditemukan

1. **Double `/api/` Prefix**: Komentar di `frontend/.env` menunjukkan URL production `https://elektro-stock.vercel.app/api/api/` — double prefix `/api/api/`. Route backend ada di `/api/profile` (prefix `/api` sudah dari Laravel), tapi request dikirim ke `/api/api/profile`.
2. **VITE_API_URL Production Salah**: Variabel `VITE_API_URL` di environment production platform (Vercel/Netlify) mungkin di-set dengan nilai yang salah.

### BUG-4: Tooltip Tidak Ada

1. **CSS `truncate` Tanpa `title`**: `<td class="... max-w-xs truncate">` memotong teks secara visual tapi tidak menyediakan cara untuk membaca teks penuh. Solusi termudah adalah menambahkan `title` attribute native HTML. Solusi lebih baik adalah komponen tooltip Tailwind.

### BUG-5: Modal Detail Tidak Ada

1. **Event Handler Tidak Ada**: Tag `<tr>` tidak memiliki `@click` handler. Tidak ada komponen `TransactionDetailModal` di codebase.
2. **Komponen Belum Dibuat**: Perlu membuat komponen baru atau menggunakan kembali `ReceiptModal` sebagai base, dengan layout yang lebih detail.

### BUG-6: PDF Download Bermasalah

1. **CORS pada Resource Gambar**: `html2canvas` dengan `useCORS: true` mencoba load gambar dari URL production. Jika server tidak mengirim header CORS yang tepat, canvas tainted → `toDataURL()` throw SecurityError.
2. **QR Code Rendering**: QR code di-generate sebagai data URI base64 (tidak ada masalah CORS), tapi gambar avatar atau logo toko dari URL eksternal bisa menyebabkan masalah.
3. **Catatan**: Berdasarkan analisis kode, implementasi PDF sudah ada dan secara teori benar. Bug ini kemungkinan hanya manifest di production akibat CORS.

### BUG-7: Tidak Ada Cache Check

1. **`onMounted` Tanpa Guard**: `onMounted(() => { loadUserData() })` selalu memanggil `getMe()` tanpa memeriksa `user.value`. Auth store sudah menyimpan data user di memory (`const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))`), tapi `Profile.vue` tidak memanfaatkannya.

---

## Correctness Properties

Property 1: Bug Condition - Production Deploy Berhasil (BUG-1 & BUG-2)

_For any_ deployment ke environment production di mana Dockerfile dieksekusi dengan `APP_KEY` ter-set di environment variables dan startup script dijalankan, the fixed system SHALL berhasil melakukan `php artisan migrate --seed`, membuat symlink storage, membuat direktori upload, dan memproses login admin dengan benar serta menyimpan file upload tanpa error filesystem.

**Validates: Requirements 2.1, 2.2, 2.3**

Property 2: Bug Condition - Profile Endpoint Ditemukan (BUG-3)

_For any_ request dari frontend ke endpoint profil dengan `VITE_API_URL` yang di-set benar (tanpa double prefix), the fixed system SHALL menemukan route `POST /api/profile`, memproses update profil, dan mengembalikan response 200 dengan data user yang diperbarui.

**Validates: Requirements 3.1, 3.2**

Property 3: Bug Condition - Keterangan Terbaca Sepenuhnya (BUG-4)

_For any_ baris di tabel riwayat stok dengan kolom keterangan yang terpotong secara visual (teks melebihi lebar kolom), the fixed component SHALL menampilkan tooltip saat hover yang berisi teks keterangan lengkap tanpa memotong karakter apapun.

**Validates: Requirements 4.1, 4.2**

Property 4: Bug Condition - Modal Detail Tersedia (BUG-5)

_For any_ klik pada baris transaksi di tabel riwayat stok, the fixed component SHALL menampilkan modal detail yang berisi seluruh field snapshot transaksi (tipe, produk, kode, brand, kategori, harga beli, harga jual, qty, unit, keterangan, tanggal, admin) beserta tombol "Lihat Struk" di dalam modal tersebut.

**Validates: Requirements 5.1, 5.2**

Property 5: Bug Condition - PDF Download Berfungsi (BUG-6)

_For any_ klik pada tombol "Download PDF" di dalam `ReceiptModal`, the fixed component SHALL menghasilkan file PDF yang berisi informasi lengkap transaksi dan menyimpannya ke perangkat user tanpa error CORS atau rendering failure.

**Validates: Requirements 6.1, 6.2**

Property 6: Bug Condition - Profile Gunakan Cache (BUG-7)

_For any_ mount ulang `Profile.vue` dalam sesi yang sama di mana `user.value` sudah tersedia di auth store (bukan null), the fixed component SHALL mengisi form langsung dari store tanpa melakukan API call `GET /api/me`.

**Validates: Requirements 7.1, 7.2**

Property 7: Preservation - Perilaku Existing Tidak Berubah

_For any_ input yang tidak termasuk dalam bug condition masing-masing (logout, tambah produk tanpa foto, update produk, transaksi stok, filter riwayat, ganti password, tombol Refresh Profil, upload avatar valid, tutup ReceiptModal), the fixed system SHALL menghasilkan perilaku yang identik dengan sistem sebelum perbaikan.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9**

---

## Fix Implementation

### BUG-1: Tambahkan Startup Script di Dockerfile

**File**: `backend/Dockerfile` + `backend/entrypoint.sh` (file baru)

**Specific Changes**:

1. **Buat `entrypoint.sh`**: Script shell yang menjalankan `php artisan migrate --force` dan `php artisan db:seed --force` sebelum menjalankan web server. Gunakan flag `--force` untuk menghindari prompt konfirmasi di production.
2. **Ubah `CMD` di Dockerfile**: Ganti `CMD ["sh", "-c", "frankenphp php-server ..."]` dengan `ENTRYPOINT ["sh", "/app/entrypoint.sh"]` yang memanggil migrate/seed lalu baru start server.
3. **Dokumentasi `APP_KEY`**: Tambahkan komentar di `README.md` atau `.env.example` bahwa `APP_KEY` wajib di-set di environment variables platform sebelum deploy.

```
entrypoint.sh:
  php artisan migrate --force
  php artisan db:seed --force
  php artisan storage:link --force   ← juga handles BUG-2
  exec frankenphp php-server -r public/ --listen 0.0.0.0:${PORT:-10000}
```

### BUG-2: Tambahkan Direktori dan Storage Link di Dockerfile

**File**: `backend/Dockerfile` (dan `entrypoint.sh` dari BUG-1)

**Specific Changes**:

1. **Tambahkan direktori di `RUN mkdir -p`**: Tambahkan `storage/app/public/products` dan `storage/app/public/avatars` ke perintah `mkdir` yang sudah ada.
2. **Jalankan `storage:link` di startup**: Tambahkan `php artisan storage:link --force` di `entrypoint.sh` (digabung dengan BUG-1). Harus di runtime (bukan build time) karena perlu filesystem yang writable.
3. **Chmod direktori baru**: Pastikan direktori baru ikut terkena `chmod -R 775`.

### BUG-3: Perbaiki VITE_API_URL di Production

**File**: `frontend/.env.production` (atau env vars di deployment platform)

**Specific Changes**:

1. **Set `VITE_API_URL` yang benar**: URL harus berformat `https://[host]/api/` (satu prefix `/api/` saja), karena `authService.js` sudah memakai path relatif `/profile`, `/login`, dll.
2. **Hapus atau perbaiki komentar**: Baris `# VITE_API_URL=https://elektro-stock.vercel.app/api/api/` di `.env` lokal harus dikoreksi menjadi `https://elektro-stock.vercel.app/api/` untuk mencegah copy-paste error.
3. **Verifikasi di deployment platform**: Pastikan env var `VITE_API_URL` di Vercel/Netlify di-set dengan benar.

### BUG-4: Tambahkan Tooltip pada Kolom Keterangan

**File**: `frontend/src/pages/stock/StockHistory.vue`

**Specific Changes**:

1. **Tambahkan `title` attribute**: Ubah `<td class="... truncate">{{ t.description || '-' }}</td>` menjadi `<td ... :title="t.description || ''" class="... truncate">`.
2. **Tambahkan wrapper `group`**: Untuk tooltip Tailwind yang lebih polished, tambahkan `group` pada `<tr>` dan elemen tooltip tersembunyi yang muncul dengan `group-hover:visible`.

### BUG-5: Tambahkan Modal Detail Transaksi

**File baru**: `frontend/src/components/common/TransactionDetailModal.vue`
**File diubah**: `frontend/src/pages/stock/StockHistory.vue`

**Specific Changes**:

1. **Buat `TransactionDetailModal.vue`**: Komponen modal baru yang menampilkan seluruh field transaksi dalam layout yang bersih. Termasuk tombol "Lihat Struk" yang men-trigger `ReceiptModal`.
2. **Tambahkan state di `StockHistory.vue`**: `showDetail`, `selectedDetailTx`, fungsi `openDetail(t)`.
3. **Tambahkan `@click="openDetail(t)"` pada `<tr>`**: Setiap baris tabel menjadi clickable dengan cursor pointer.
4. **Integrasikan `ReceiptModal` di dalam `TransactionDetailModal`**: Atau emitkan event dari `TransactionDetailModal` ke `StockHistory.vue` untuk membuka `ReceiptModal`.

### BUG-6: Perbaiki CORS pada html2canvas

**File**: `frontend/src/components/common/ReceiptModal.vue`
**File**: `backend/config/cors.php` atau middleware

**Specific Changes**:

1. **Pastikan gambar avatar menggunakan URL relative atau data URI**: Jika avatar di-load dari `storage/avatars/`, pastikan URL menggunakan origin yang sama atau gambar di-convert ke base64 sebelum di-render ke canvas.
2. **Tambahkan CORS header untuk storage**: Pastikan backend mengirim header `Access-Control-Allow-Origin` untuk request ke `/storage/*`.
3. **Fallback jika gambar gagal load**: Tambahkan `onError` handler pada `<img>` di receipt untuk mengganti dengan placeholder jika gambar gagal di-load oleh `html2canvas`.

### BUG-7: Tambahkan Cache Check di Profile.vue

**File**: `frontend/src/pages/profile/Profile.vue`

**Specific Changes**:

1. **Periksa `user.value` di `onMounted`**: Ubah `onMounted(() => { loadUserData() })` menjadi:
   ```
   onMounted(() => {
     if (user.value) {
       // isi form dari store tanpa API call
       profileForm.name = user.value.name || ''
       profileForm.email = user.value.email || ''
       profileForm.phone = user.value.phone || ''
       profileForm.role = user.value.role || 'Admin'
       profileForm.address = user.value.address || ''
       avatarPreview.value = user.value.avatar ? getProductImageUrl(user.value.avatar) : null
     } else {
       loadUserData()
     }
   })
   ```
2. **Tombol "Refresh Profil" tetap memanggil `loadUserData(true)`**: Tidak ada perubahan pada path force refresh.

---

## Testing Strategy

### Validation Approach

Strategi testing mengikuti dua fase: (1) verifikasi bug terjadi pada kode unfixed (exploratory), (2) verifikasi fix bekerja dan preservasi tidak rusak (fix checking + preservation checking).

---

### Exploratory Bug Condition Checking

**Goal**: Konfirmasi atau refutasi root cause analysis dengan menjalankan test pada kode yang belum diperbaiki.

**Test Plan**: Simulasikan kondisi deploy production dan periksa apakah setiap bug terjadi seperti yang dianalisis.

**Test Cases**:

1. **BUG-1 Exploration**: Build Docker image dari Dockerfile saat ini, jalankan container tanpa `APP_KEY`, coba login → ekspektasi: error "Email atau password salah" (akan gagal di unfixed code)
2. **BUG-2 Exploration**: Build container, coba upload foto produk → ekspektasi: error "Unable to create a directory" (akan gagal di unfixed code)
3. **BUG-3 Exploration**: Set `VITE_API_URL=https://host/api/api/`, coba POST ke `/profile` → ekspektasi: 404 (akan gagal di unfixed code)
4. **BUG-4 Exploration**: Render `StockHistory.vue` dengan deskripsi panjang, hover ke kolom keterangan → ekspektasi: tidak ada tooltip (akan gagal di unfixed code)
5. **BUG-5 Exploration**: Klik baris di tabel riwayat stok → ekspektasi: tidak ada modal muncul (akan gagal di unfixed code)
6. **BUG-6 Exploration**: Klik "Download PDF" di `ReceiptModal` pada environment production dengan gambar cross-origin → ekspektasi: PDF kosong atau error (mungkin gagal di unfixed code)
7. **BUG-7 Exploration**: Mount `Profile.vue` dua kali dalam satu sesi, monitor network tab → ekspektasi: dua request `GET /api/me` (akan gagal di unfixed code)

**Expected Counterexamples**:

- Container tanpa `APP_KEY` → semua password verification gagal
- Container tanpa `storage:link` → semua upload gagal dengan filesystem error
- Double `/api/api/` prefix → semua request ke profile endpoint → 404

---

### Fix Checking

**Goal**: Verifikasi bahwa untuk semua input di mana bug condition terpenuhi, fungsi yang sudah diperbaiki menghasilkan perilaku yang benar.

**BUG-1 & BUG-2 Fix Check:**
```
FOR ALL deployment WHERE isBugCondition_BUG1(deployment) OR isBugCondition_BUG2(deployment) DO
  result := deployWithFixedDockerfile(deployment)
  ASSERT result.loginSucceeds = true
  ASSERT result.uploadSucceeds = true
  ASSERT result.symlinkExists = true
  ASSERT result.dirExists = true
END FOR
```

**BUG-3 Fix Check:**
```
FOR ALL request WHERE isBugCondition_BUG3(request) DO
  result := sendWithCorrectedBaseURL(request)
  ASSERT result.statusCode = 200
  ASSERT result.body.success = true
END FOR
```

**BUG-4 Fix Check:**
```
FOR ALL row WHERE isBugCondition_BUG4(row) DO
  result := renderFixedStockHistory(row)
  ASSERT result.tooltipVisible ON hover = true
  ASSERT result.tooltipText = row.description
END FOR
```

**BUG-5 Fix Check:**
```
FOR ALL click WHERE isBugCondition_BUG5(click) DO
  result := clickRowInFixedStockHistory(click)
  ASSERT result.modalVisible = true
  ASSERT result.modalContains(allTransactionFields) = true
END FOR
```

**BUG-7 Fix Check:**
```
FOR ALL mount WHERE isBugCondition_BUG7(mount) DO
  result := mountFixedProfileVue(mount)
  ASSERT result.apiCallCount = 0
  ASSERT result.formFilledFromStore = true
END FOR
```

---

### Preservation Checking

**Goal**: Verifikasi bahwa untuk semua input di mana bug condition TIDAK terpenuhi, perilaku tidak berubah dari sebelum perbaikan.

```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT originalBehavior(input) = fixedBehavior(input)
END FOR
```

**Testing Approach**: Property-based testing direkomendasikan untuk preservation checking karena:
- Menghasilkan banyak test case otomatis di seluruh domain input
- Menangkap edge case yang mungkin terlewat oleh unit test manual
- Memberikan jaminan kuat bahwa perilaku tidak berubah untuk semua input non-buggy

**Test Plan**:

1. **Logout Preservation**: Verifikasi logout tetap menghapus token dan membersihkan state; tidak terdampak perubahan Dockerfile atau cache logic
2. **Produk Tanpa Foto Preservation**: Verifikasi tambah/edit produk tanpa foto tetap berhasil setelah fix BUG-2
3. **Filter Riwayat Preservation**: Verifikasi filter search/kategori/brand/tipe tetap bekerja setelah fix BUG-4 dan BUG-5
4. **Tombol Refresh Profil Preservation**: Verifikasi `loadUserData(true)` tetap memanggil API meskipun cache check aktif (BUG-7)
5. **Tutup Modal Preservation**: Verifikasi menutup `ReceiptModal` atau `TransactionDetailModal` tidak mengubah state filter tabel

---

### Unit Tests

- Test `entrypoint.sh` menjalankan `migrate`, `seed`, `storage:link` dalam urutan yang benar
- Test `StockHistory.vue` merender `title` attribute pada kolom keterangan dengan teks yang sesuai
- Test `StockHistory.vue` membuka `TransactionDetailModal` ketika baris diklik
- Test `Profile.vue` tidak memanggil `getMe()` ketika `user.value` sudah ada di store
- Test `Profile.vue` memanggil `getMe()` ketika `user.value` adalah null
- Test `Profile.vue` memanggil `getMe()` ketika tombol "Refresh Profil" ditekan (force = true)
- Test `TransactionDetailModal` menampilkan semua field snapshot transaksi
- Test `TransactionDetailModal` menampilkan tombol "Lihat Struk"

### Property-Based Tests

- Menghasilkan string keterangan dengan panjang acak (1–500 karakter) dan verifikasi `title` attribute selalu berisi teks penuh (Property 3)
- Menghasilkan banyak skenario login dengan `APP_KEY` yang di-set dan tidak di-set, verifikasi behavior login konsisten (Property 1)
- Menghasilkan banyak skenario mount `Profile.vue` dengan `user.value` null/non-null dan verifikasi jumlah API call benar (Property 6)
- Menghasilkan kombinasi filter riwayat stok dan verifikasi hasil filter tidak berubah setelah semua perbaikan UI (Property 7)

### Integration Tests

- End-to-end deploy test: build Docker image → jalankan container → login → upload foto → verifikasi semua berhasil
- End-to-end profile flow: login → buka Profil (cek 1 API call) → navigasi → kembali ke Profil (cek 0 API call tambahan) → klik Refresh (cek 1 API call)
- End-to-end riwayat stok: buka halaman → klik baris → modal detail muncul → klik "Lihat Struk" → ReceiptModal muncul → klik "Download PDF" → file terunduh
- Cross-origin image test: verifikasi `html2canvas` berhasil render receipt dengan gambar avatar dari storage URL
