# Bugfix Requirements Document

## Introduction

ElectroStock (sistem manajemen inventaris toko elektronik berbasis Vue.js + Laravel REST API) memiliki tujuh bug yang perlu diperbaiki. Tiga bug bersifat kritis di environment production (login gagal, upload foto produk gagal, dan route profil 404). Empat bug berada di lapisan UI/UX (kolom keterangan terpotong di riwayat stok, tidak ada modal detail transaksi, download PDF struk belum berfungsi, dan halaman profil tidak menggunakan cache). Bug-bug ini memengaruhi operasional harian admin toko dan integritas data di environment production.

## Bug Analysis

### Current Behavior (Defect)

#### BUG-1: Login Gagal di Production

1.1 WHEN admin mencoba login dengan kredensial yang benar di environment production THEN the system mengembalikan error "Email atau password salah" meskipun user seeder sudah dijalankan

1.2 WHEN backend di-redeploy ke cloud tanpa APP_KEY yang ter-set di environment variables THEN the system tidak dapat memverifikasi hash password karena enkripsi berbeda sehingga autentikasi selalu gagal

1.3 WHEN backend di-deploy tanpa menjalankan `php artisan migrate` dan `php artisan db:seed` THEN the system tidak memiliki user di database sehingga selalu gagal login

#### BUG-2: Upload Foto Produk Gagal di Production

2.1 WHEN admin mencoba mengupload foto produk di environment production THEN the system mengembalikan error "Unable to create a directory at /var/task/user/storage/app/public/products"

2.2 WHEN backend di-deploy tanpa menjalankan `php artisan storage:link` THEN the system tidak dapat menyimpan file ke direktori `storage/app/public/` karena symlink belum dibuat

2.3 WHEN Dockerfile tidak menyertakan perintah `php artisan storage:link` dan pembuatan direktori `storage/app/public` THEN the system gagal menyimpan foto produk dan avatar profil di production

#### BUG-3: Route `/api/profile` Tidak Ditemukan

3.1 WHEN frontend mengirim request POST ke `/api/profile` untuk menyimpan data profil THEN the system mengembalikan error 404 "The route api/profile could not be found"

3.2 WHEN frontend menggunakan URL endpoint `/api/profile` tetapi backend mendefinisikan route di `/api/profile` tanpa prefix `/api` yang benar di konfigurasi axios THEN the system tidak dapat menemukan route yang dimaksud

#### BUG-4: Kolom Keterangan Terpotong di Halaman Riwayat Stok

4.1 WHEN tabel riwayat stok menampilkan baris dengan kolom "Keterangan" yang berisi teks panjang THEN the system memotong teks dengan CSS `truncate` tanpa memberikan cara bagi user untuk membaca isi lengkap keterangan tersebut

4.2 WHEN user mengarahkan kursor ke kolom keterangan yang terpotong THEN the system tidak menampilkan tooltip atau mekanisme lain untuk membaca teks lengkap

#### BUG-5: Tidak Ada Modal Detail Transaksi di Riwayat Stok

5.1 WHEN user mengklik baris transaksi di halaman riwayat stok THEN the system tidak merespons atau tidak menampilkan detail lengkap transaksi tersebut

5.2 WHEN user ingin melihat detail transaksi termasuk semua field snapshot (kode produk, brand, kategori, harga beli, harga jual, qty, keterangan, admin) THEN the system tidak menyediakan tampilan detail terpusat selain tombol "Struk" yang sudah ada

#### BUG-6: Download PDF Struk Transaksi Belum Berfungsi

6.1 WHEN user membuka modal struk transaksi dari halaman riwayat stok THEN the system tidak menyediakan tombol atau mekanisme untuk mengunduh struk dalam format PDF

6.2 WHEN user ingin mengarsipkan atau mencetak bukti transaksi THEN the system tidak memiliki fitur ekspor PDF sehingga user hanya bisa melihat struk di layar

#### BUG-7: Halaman Profil Tidak Ada Cache

7.1 WHEN user berpindah halaman kemudian kembali ke halaman Profil THEN the system melakukan API call `GET /api/me` ulang setiap kali `onMounted` dipanggil meskipun data profil belum berubah

7.2 WHEN halaman Profil di-mount ulang dalam sesi yang sama THEN the system tidak menggunakan data yang sudah ada di store Pinia/auth store sehingga terjadi request jaringan yang tidak perlu

---

### Expected Behavior (Correct)

#### BUG-1: Login Harus Berhasil di Production

2.1 WHEN admin mencoba login dengan kredensial yang benar di environment production THEN the system SHALL memvalidasi password dengan benar dan mengembalikan token Sanctum yang valid

2.2 WHEN backend di-deploy ke cloud THEN the system SHALL memiliki APP_KEY yang ter-set di environment variables production sehingga Hash::check() berjalan dengan benar

2.3 WHEN backend di-deploy ke cloud THEN the system SHALL menjalankan `php artisan migrate --seed` atau perintah setara melalui startup script/Dockerfile sehingga user admin tersedia di database

#### BUG-2: Upload Foto Produk Harus Berhasil di Production

2.1 WHEN admin mengupload foto produk di environment production THEN the system SHALL menyimpan file ke direktori yang benar dan mengembalikan path file yang valid

2.2 WHEN backend di-deploy THEN the system SHALL memiliki direktori `storage/app/public/products` dan `storage/app/public/avatars` yang sudah dibuat dan dapat ditulis

2.3 WHEN Dockerfile dijalankan THEN the system SHALL membuat symlink storage (`php artisan storage:link`) dan direktori publik yang diperlukan sehingga upload file berfungsi di production

#### BUG-3: Route `/api/profile` Harus Ditemukan

3.1 WHEN frontend mengirim request POST ke endpoint profil THEN the system SHALL menemukan dan memproses route tersebut, mengembalikan response 200 dengan data profil yang diperbarui

3.2 WHEN konfigurasi axios base URL sudah benar dan route terdefinisi di backend THEN the system SHALL berhasil memproses update profil dan mengembalikan data user yang sudah diperbarui

#### BUG-4: Kolom Keterangan Harus Terbaca Sepenuhnya

4.1 WHEN tabel riwayat stok menampilkan baris dengan teks keterangan yang panjang THEN the system SHALL menampilkan teks yang terpotong secara rapi dengan indikator visual (elipsis) dan tooltip saat hover yang menampilkan teks lengkap

4.2 WHEN user mengarahkan kursor ke kolom keterangan yang terpotong THEN the system SHALL menampilkan konten keterangan lengkap dalam tooltip sehingga user dapat membacanya tanpa membuka modal

#### BUG-5: Modal Detail Transaksi Harus Tersedia

5.1 WHEN user mengklik baris transaksi di halaman riwayat stok THEN the system SHALL menampilkan modal/popup yang berisi seluruh detail transaksi termasuk snapshot produk, harga, quantity, keterangan, tanggal, dan nama admin

5.2 WHEN modal detail transaksi terbuka THEN the system SHALL menampilkan tombol "Lihat Struk" di dalam modal tersebut sehingga user dapat langsung mengakses struk dari detail transaksi

#### BUG-6: Download PDF Struk Harus Tersedia

6.1 WHEN user membuka modal struk transaksi THEN the system SHALL menampilkan tombol "Download PDF" yang mengunduh struk transaksi dalam format PDF ke perangkat user

6.2 WHEN user mengklik tombol download PDF THEN the system SHALL menghasilkan file PDF yang berisi informasi lengkap transaksi (tipe, nomor transaksi, produk, harga, qty, tanggal, admin) dan menyimpannya ke perangkat

#### BUG-7: Halaman Profil Harus Menggunakan Cache

7.1 WHEN user kembali ke halaman Profil dalam sesi yang sama dan data profil sudah ada di auth store THEN the system SHALL menggunakan data dari store tanpa melakukan API call ulang ke `GET /api/me`

7.2 WHEN halaman Profil di-mount THEN the system SHALL memeriksa apakah data user sudah tersedia di auth store; jika sudah ada SHALL mengisi form langsung dari store tanpa network request

---

### Unchanged Behavior (Regression Prevention)

3.1 WHEN user yang sudah login melakukan logout THEN the system SHALL CONTINUE TO menghapus token Sanctum dari database dan membersihkan state autentikasi di frontend

3.2 WHEN admin menambahkan produk baru tanpa foto THEN the system SHALL CONTINUE TO menyimpan produk dengan field image bernilai null tanpa error

3.3 WHEN admin mengubah data produk yang sudah ada (nama, harga, stok minimum) tanpa mengubah foto THEN the system SHALL CONTINUE TO memperbarui data produk tanpa mengubah atau menghapus foto yang sudah ada

3.4 WHEN admin melakukan transaksi stok masuk (IN) atau stok keluar (OUT) THEN the system SHALL CONTINUE TO mencatat snapshot produk dengan benar dan memperbarui jumlah stok produk secara atomik

3.5 WHEN user mengakses halaman riwayat stok dengan filter aktif (search, kategori, brand, tipe) THEN the system SHALL CONTINUE TO menampilkan hasil yang sesuai dengan filter yang dipilih

3.6 WHEN user mengubah password dengan current_password yang benar THEN the system SHALL CONTINUE TO memperbarui password dengan hash baru dan mengembalikan response sukses

3.7 WHEN user menekan tombol "Refresh Profil" di halaman Profil THEN the system SHALL CONTINUE TO melakukan API call `GET /api/me` untuk memperbarui data profil dari server meskipun cache aktif

3.8 WHEN admin mengupload avatar profil yang valid (JPG/PNG/WEBP, maksimal 2MB) THEN the system SHALL CONTINUE TO menyimpan avatar dan mengembalikan URL yang dapat diakses

3.9 WHEN modal struk ditutup THEN the system SHALL CONTINUE TO menutup modal tanpa mengubah state tabel riwayat stok yang sedang ditampilkan
