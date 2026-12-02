<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useAuth } from '../../stores/auth'
import { getMe, updateProfile, updatePassword } from '../../services/authService'
import { getProductImageUrl } from '../../utils/productImage'
import { getCache, hasValidCache } from '../../utils/cache'
import ToastNotification from '../../components/common/ToastNotification.vue'
import LoadingSpinner from '../../components/common/LoadingSpinner.vue'
import {
  User,
  Mail,
  Phone,
  MapPin,
  Shield,
  KeyRound,
  Camera,
  CheckCircle2,
  RefreshCw,
  Save,
  AlertCircle,
  Calendar,
} from 'lucide-vue-next'

const { user, updateUser } = useAuth()

const loading = ref(false)
const refreshing = ref(false)
const savingProfile = ref(false)
const changingPassword = ref(false)

// Toast State
const showToast = ref(false)
const toastType = ref('success')
const toastTitle = ref('')
const toastMessage = ref('')

const openToast = (type, title, message) => {
  toastType.value = type
  toastTitle.value = title
  toastMessage.value = message
  showToast.value = true
}

// Profile Form State
const profileForm = reactive({
  name: '',
  email: '',
  phone: '',
  role: 'Admin',
  address: '',
  avatar: null,
})

const avatarPreview = ref(null)
const fileInputRef = ref(null)

// Password Form State
const passwordForm = reactive({
  current_password: '',
  password: '',
  password_confirmation: '',
})

const profileErrors = ref({})
const passwordErrors = ref({})

const loadUserData = async (force = false) => {
  const isForce = force === true
  if (isForce) {
    refreshing.value = true
  } else if (!hasValidCache('me')) {
    loading.value = true
  }

  try {
    const cachedMe = !isForce ? getCache('me') : null
    if (cachedMe) {
      profileForm.name = cachedMe.name || ''
      profileForm.email = cachedMe.email || ''
      profileForm.phone = cachedMe.phone || ''
      profileForm.role = cachedMe.role || 'Admin'
      profileForm.address = cachedMe.address || ''
      avatarPreview.value = cachedMe.avatar ? getProductImageUrl(cachedMe.avatar) : null
      profileForm.avatar = null
    }

    const res = await getMe(isForce)
    const userData = res.data.data || res.data
    updateUser(userData)

    profileForm.name = userData.name || ''
    profileForm.email = userData.email || ''
    profileForm.phone = userData.phone || ''
    profileForm.role = userData.role || 'Admin'
    profileForm.address = userData.address || ''
    avatarPreview.value = userData.avatar ? getProductImageUrl(userData.avatar) : null
    profileForm.avatar = null
  } catch (err) {
    openToast('error', 'Gagal Memuat Profil', err.response?.data?.message || 'Tidak dapat mengambil data profil.')
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

const triggerAvatarSelect = () => {
  fileInputRef.value?.click()
}

const handleAvatarChange = (e) => {
  const file = e.target.files?.[0]
  if (!file) return

  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
  if (!validTypes.includes(file.type)) {
    openToast('error', 'Format Tidak Didukung', 'Gunakan foto berformat PNG, JPG, JPEG, atau WEBP.')
    return
  }

  if (file.size > 2 * 1024 * 1024) {
    openToast('error', 'Ukuran Terlalu Besar', 'Maksimal ukuran foto adalah 2 MB.')
    return
  }

  profileForm.avatar = file
  avatarPreview.value = URL.createObjectURL(file)
}

const handleSaveProfile = async () => {
  savingProfile.value = true
  profileErrors.value = {}

  try {
    const formData = new FormData()
    formData.append('name', profileForm.name)
    formData.append('email', profileForm.email)
    if (profileForm.phone) formData.append('phone', profileForm.phone)
    if (profileForm.role) formData.append('role', profileForm.role)
    if (profileForm.address) formData.append('address', profileForm.address)
    if (profileForm.avatar) formData.append('avatar', profileForm.avatar)

    const res = await updateProfile(formData)
    const updated = res.data.data
    updateUser(updated)
    avatarPreview.value = updated.avatar ? getProductImageUrl(updated.avatar) : null
    profileForm.avatar = null

    openToast('success', 'Profil Berhasil Disimpan', 'Data identitas profil Anda telah diperbarui.')
  } catch (err) {
    if (err.response?.status === 422) {
      profileErrors.value = err.response.data.errors || {}
      openToast('error', 'Validasi Gagal', 'Harap periksa isian data formulir Anda.')
    } else {
      openToast('error', 'Gagal Menyimpan', err.response?.data?.message || 'Terjadi kesalahan saat menyimpan profil.')
    }
  } finally {
    savingProfile.value = false
  }
}

const handleChangePassword = async () => {
  if (passwordForm.password !== passwordForm.password_confirmation) {
    passwordErrors.value = { password_confirmation: ['Konfirmasi password baru tidak cocok.'] }
    return
  }

  changingPassword.value = true
  passwordErrors.value = {}

  try {
    await updatePassword({
      current_password: passwordForm.current_password,
      password: passwordForm.password,
      password_confirmation: passwordForm.password_confirmation,
    })

    passwordForm.current_password = ''
    passwordForm.password = ''
    passwordForm.password_confirmation = ''

    openToast('success', 'Password Berhasil Diubah', 'Kata sandi akun Anda telah diperbarui.')
  } catch (err) {
    if (err.response?.status === 422) {
      passwordErrors.value = err.response.data.errors || {}
      openToast('error', 'Gagal Ubah Password', err.response.data.message || 'Periksa kembali password Anda.')
    } else {
      openToast('error', 'Gagal', err.response?.data?.message || 'Terjadi kesalahan sistem.')
    }
  } finally {
    changingPassword.value = false
  }
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

onMounted(() => {
  loadUserData()
})
</script>

<template>
  <ToastNotification
    :show="showToast"
    :type="toastType"
    :title="toastTitle"
    :message="toastMessage"
    @close="showToast = false"
  />

  <div class="space-y-6 max-w-5xl mx-auto">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold text-slate-800 flex items-center gap-2">
          <User class="text-blue-600" :size="24" />
          Profil & Pengaturan Akun
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 mt-0.5">
          Kelola informasi identitas, kontak, foto profil, dan keamanan akun Anda.
        </p>
      </div>

      <!-- Reload button -->
      <button
        @click="loadUserData(true)"
        :disabled="refreshing"
        class="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 active:scale-95 transition disabled:opacity-50 shadow-2xs"
        title="Muat ulang data profil"
      >
        <RefreshCw :size="14" :class="refreshing ? 'animate-spin' : ''" />
        <span>{{ refreshing ? 'Memuat...' : 'Refresh Profil' }}</span>
      </button>
    </div>

    <LoadingSpinner v-if="loading" text="Memuat profil pengguna..." />

    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Left Column: User Summary Card -->
      <div class="space-y-6">
        <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs text-center space-y-4">
          <!-- Avatar display with upload button -->
          <div class="relative mx-auto w-28 h-28">
            <input
              ref="fileInputRef"
              type="file"
              accept="image/png, image/jpeg, image/webp, image/jpg"
              @change="handleAvatarChange"
              class="hidden"
            />
            <div class="w-28 h-28 rounded-full overflow-hidden border-4 border-blue-50 shadow-md bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-3xl font-black">
              <img
                v-if="avatarPreview"
                :src="avatarPreview"
                alt="Foto Profil"
                class="w-full h-full object-cover"
              />
              <span v-else>{{ profileForm.name ? profileForm.name.charAt(0).toUpperCase() : 'A' }}</span>
            </div>
            <button
              type="button"
              @click="triggerAvatarSelect"
              class="absolute bottom-0 right-0 p-2 rounded-full bg-blue-600 text-white hover:bg-blue-700 shadow-md active:scale-90 transition"
              title="Ganti Foto Profil"
            >
              <Camera :size="16" />
            </button>
          </div>

          <div>
            <h2 class="text-lg font-bold text-slate-800">{{ user?.name || profileForm.name }}</h2>
            <p class="text-xs text-slate-500 font-medium">{{ user?.email || profileForm.email }}</p>
            <span class="inline-block mt-2 rounded-full bg-blue-100 text-blue-800 px-3 py-0.5 text-xs font-bold">
              {{ user?.role || profileForm.role || 'Administrator' }}
            </span>
          </div>

          <div class="pt-4 border-t border-slate-100 text-left space-y-2.5 text-xs text-slate-600">
            <div class="flex items-center gap-2">
              <Calendar :size="14" class="text-slate-400 shrink-0" />
              <span>Bergabung sejak: <strong>{{ formatDate(user?.created_at) }}</strong></span>
            </div>
            <div class="flex items-center gap-2">
              <Shield :size="14" class="text-emerald-500 shrink-0" />
              <span>Status Akun: <strong class="text-emerald-600">Aktif & Terverifikasi</strong></span>
            </div>
          </div>
        </div>

        <!-- Quick Tips Card -->
        <div class="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 space-y-2">
          <div class="flex items-center gap-2 text-blue-800 font-bold text-xs uppercase tracking-wider">
            <Shield :size="14" />
            Tips Keamanan
          </div>
          <p class="text-xs text-slate-600 leading-relaxed">
            Gunakan kata sandi unik minimal 6 karakter dengan kombinasi huruf dan angka. Simpan kredensial dengan aman untuk melindungi data operasional toko.
          </p>
        </div>
      </div>

      <!-- Right Column: Edit Forms (Profile Info & Password) -->
      <div class="lg:col-span-2 space-y-6">
        <!-- 1. Edit Profile Form -->
        <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div class="flex items-center gap-2 pb-3 border-b border-slate-100">
            <User :size="18" class="text-blue-600" />
            <h3 class="text-base font-bold text-slate-800">Identitas Pengguna</h3>
          </div>

          <form @submit.prevent="handleSaveProfile" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <!-- Nama -->
              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Nama Lengkap <span class="text-red-500">*</span>
                </label>
                <div class="relative">
                  <User :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    v-model="profileForm.name"
                    type="text"
                    required
                    placeholder="Nama lengkap Anda"
                    class="w-full rounded-xl border pl-9 pr-3 py-2.5 text-xs sm:text-sm outline-none transition"
                    :class="profileErrors.name ? 'border-red-500' : 'border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'"
                  />
                </div>
                <span v-if="profileErrors.name" class="text-xs text-red-500 mt-1 block">{{ profileErrors.name[0] }}</span>
              </div>

              <!-- Email -->
              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Alamat Email <span class="text-red-500">*</span>
                </label>
                <div class="relative">
                  <Mail :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    v-model="profileForm.email"
                    type="email"
                    required
                    placeholder="nama@email.com"
                    class="w-full rounded-xl border pl-9 pr-3 py-2.5 text-xs sm:text-sm outline-none transition"
                    :class="profileErrors.email ? 'border-red-500' : 'border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'"
                  />
                </div>
                <span v-if="profileErrors.email" class="text-xs text-red-500 mt-1 block">{{ profileErrors.email[0] }}</span>
              </div>

              <!-- No Telepon -->
              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Nomor HP / WhatsApp
                </label>
                <div class="relative">
                  <Phone :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    v-model="profileForm.phone"
                    type="tel"
                    placeholder="misal: 08123456789"
                    class="w-full rounded-xl border pl-9 pr-3 py-2.5 text-xs sm:text-sm outline-none transition"
                    :class="profileErrors.phone ? 'border-red-500' : 'border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'"
                  />
                </div>
                <span v-if="profileErrors.phone" class="text-xs text-red-500 mt-1 block">{{ profileErrors.phone[0] }}</span>
              </div>

              <!-- Role / Jabatan -->
              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Jabatan / Peran
                </label>
                <div class="relative">
                  <Shield :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    v-model="profileForm.role"
                    type="text"
                    placeholder="misal: Owner / Admin Toko"
                    class="w-full rounded-xl border pl-9 pr-3 py-2.5 text-xs sm:text-sm outline-none transition"
                    :class="profileErrors.role ? 'border-red-500' : 'border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'"
                  />
                </div>
              </div>
            </div>

            <!-- Alamat -->
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase mb-1">
                Alamat / Keterangan Tambahan
              </label>
              <textarea
                v-model="profileForm.address"
                rows="2"
                placeholder="Alamat domisili atau catatan..."
                class="w-full rounded-xl border border-slate-300 p-3 text-xs sm:text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
              ></textarea>
            </div>

            <div class="flex justify-end pt-2">
              <button
                type="submit"
                :disabled="savingProfile"
                class="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-blue-700 active:scale-95 transition disabled:opacity-50 shadow-xs"
              >
                <Save :size="16" />
                <span>{{ savingProfile ? 'Menyimpan...' : 'Simpan Profil' }}</span>
              </button>
            </div>
          </form>
        </div>

        <!-- 2. Change Password Form -->
        <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div class="flex items-center gap-2 pb-3 border-b border-slate-100">
            <KeyRound :size="18" class="text-amber-600" />
            <h3 class="text-base font-bold text-slate-800">Keamanan & Ubah Password</h3>
          </div>

          <form @submit.prevent="handleChangePassword" class="space-y-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase mb-1">
                Password Saat Ini <span class="text-red-500">*</span>
              </label>
              <input
                v-model="passwordForm.current_password"
                type="password"
                required
                placeholder="Masukkan password akun Anda saat ini"
                class="w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm outline-none transition"
                :class="passwordErrors.current_password ? 'border-red-500' : 'border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-100'"
              />
              <span v-if="passwordErrors.current_password" class="text-xs text-red-500 mt-1 block">
                {{ passwordErrors.current_password[0] }}
              </span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Password Baru <span class="text-red-500">*</span>
                </label>
                <input
                  v-model="passwordForm.password"
                  type="password"
                  required
                  minlength="6"
                  placeholder="Minimal 6 karakter"
                  class="w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm outline-none transition"
                  :class="passwordErrors.password ? 'border-red-500' : 'border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-100'"
                />
                <span v-if="passwordErrors.password" class="text-xs text-red-500 mt-1 block">
                  {{ passwordErrors.password[0] }}
                </span>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Ulangi Password Baru <span class="text-red-500">*</span>
                </label>
                <input
                  v-model="passwordForm.password_confirmation"
                  type="password"
                  required
                  minlength="6"
                  placeholder="Ketik ulang password baru"
                  class="w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm outline-none transition"
                  :class="passwordErrors.password_confirmation ? 'border-red-500' : 'border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-100'"
                />
                <span v-if="passwordErrors.password_confirmation" class="text-xs text-red-500 mt-1 block">
                  {{ passwordErrors.password_confirmation[0] }}
                </span>
              </div>
            </div>

            <div class="flex justify-end pt-2">
              <button
                type="submit"
                :disabled="changingPassword"
                class="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-amber-700 active:scale-95 transition disabled:opacity-50 shadow-xs"
              >
                <KeyRound :size="16" />
                <span>{{ changingPassword ? 'Memproses...' : 'Ubah Password' }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>
