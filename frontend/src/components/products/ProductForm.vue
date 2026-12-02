<script setup>
import { ref, reactive, computed, watch } from 'vue'
import AppModal from '../common/AppModal.vue'
import ImageLightboxModal from '../common/ImageLightboxModal.vue'
import { createProduct, updateProduct } from '../../services/productService'
import { getProductImageUrl } from '../../utils/productImage'
import {
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  RotateCcw,
  Trash2,
  Maximize2,
  Camera,
  FileCheck,
} from 'lucide-vue-next'

const props = defineProps({
  product: {
    type: Object,
    default: null,
  },
  categories: {
    type: Array,
    default: () => [],
  },
  brands: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['close', 'saved'])

const isEdit = computed(() => !!props.product)
const loading = ref(false)
const errorMessage = ref('')
const errors = ref({})

const fileInputRef = ref(null)
const newSelectedFile = ref(null)
const showPreviewLightbox = ref(false)
const isDragging = ref(false)

const form = reactive({
  code: '',
  name: '',
  category_id: '',
  brand_id: '',
  type_model: '',
  purchase_price: '',
  selling_price: '',
  minimum_stock: 0,
  unit: 'unit',
  description: '',
  image: null,
})

const imagePreview = ref(null)

const existingImageUrl = computed(() => {
  return props.product ? getProductImageUrl(props.product) : null
})

watch(
  () => props.product,
  (val) => {
    if (val) {
      form.code = val.code || ''
      form.name = val.name || ''
      form.category_id = val.category_id || ''
      form.brand_id = val.brand_id || ''
      form.type_model = val.type_model || ''
      form.purchase_price = val.purchase_price || ''
      form.selling_price = val.selling_price || ''
      form.minimum_stock = val.minimum_stock ?? 0
      form.unit = val.unit || 'unit'
      form.description = val.description || ''
      form.image = null
      newSelectedFile.value = null
      imagePreview.value = getProductImageUrl(val)
    } else {
      form.code = ''
      form.name = ''
      form.category_id = ''
      form.brand_id = ''
      form.type_model = ''
      form.purchase_price = ''
      form.selling_price = ''
      form.minimum_stock = 0
      form.unit = 'unit'
      form.description = ''
      form.image = null
      newSelectedFile.value = null
      imagePreview.value = null
    }
  },
  { immediate: true }
)

const handleFileSelect = (file) => {
  if (!file) return

  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
  if (!validTypes.includes(file.type)) {
    errors.value = { ...errors.value, image: ['Hanya format PNG, JPG, JPEG, atau WEBP yang diperbolehkan.'] }
    return
  }

  if (file.size > 2 * 1024 * 1024) {
    errors.value = { ...errors.value, image: ['Ukuran file foto maksimal adalah 2MB.'] }
    return
  }

  delete errors.value.image
  form.image = file
  newSelectedFile.value = file
  imagePreview.value = URL.createObjectURL(file)
}

const handleFileChange = (e) => {
  const file = e.target.files?.[0]
  if (file) {
    handleFileSelect(file)
  }
}

const handleDrop = (e) => {
  isDragging.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) {
    handleFileSelect(file)
  }
}

const triggerFileInput = () => {
  fileInputRef.value?.click()
}

const cancelNewImage = () => {
  form.image = null
  newSelectedFile.value = null
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
  if (existingImageUrl.value) {
    imagePreview.value = existingImageUrl.value
  } else {
    imagePreview.value = null
  }
  delete errors.value.image
}

const formatFileSize = (bytes) => {
  if (!bytes) return ''
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

const handleSubmit = async () => {
  loading.value = true
  errorMessage.value = ''
  errors.value = {}

  try {
    const formData = new FormData()
    formData.append('code', form.code)
    formData.append('name', form.name)
    formData.append('category_id', form.category_id)
    formData.append('brand_id', form.brand_id)
    formData.append('type_model', form.type_model)
    formData.append('purchase_price', form.purchase_price)
    formData.append('selling_price', form.selling_price)
    formData.append('minimum_stock', form.minimum_stock)
    formData.append('unit', form.unit)
    if (form.description) formData.append('description', form.description)
    if (form.image) formData.append('image', form.image)

    if (isEdit.value) {
      await updateProduct(props.product.id, formData)
    } else {
      await createProduct(formData)
    }

    emit('saved')
  } catch (err) {
    if (err.response?.status === 422) {
      errors.value = err.response.data.errors || {}
      errorMessage.value = err.response.data.message || 'Harap periksa kembali inputan Anda.'
    } else {
      errorMessage.value = err.response?.data?.message || 'Terjadi kesalahan sistem.'
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <!-- Lightbox preview -->
  <ImageLightboxModal
    v-if="showPreviewLightbox && imagePreview"
    :src="imagePreview"
    @close="showPreviewLightbox = false"
  />

  <AppModal
    :title="isEdit ? 'Edit Produk' : 'Tambah Produk Baru'"
    maxWidth="max-w-xl"
    @close="emit('close')"
  >
    <form @submit.prevent="handleSubmit" class="space-y-3 max-h-[72vh] overflow-y-auto pr-1">

      <!-- Error banner -->
      <div v-if="errorMessage" class="rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-600 flex items-start gap-2">
        <span class="shrink-0 mt-0.5">⚠️</span>
        <span>{{ errorMessage }}</span>
      </div>

      <!-- Row 1: Kode + Nama -->
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Kode Produk <span class="text-red-500">*</span></label>
          <input
            v-model="form.code"
            type="text"
            placeholder="TV-SAM-001"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            :class="{ 'border-red-400 bg-red-50': errors.code }"
          />
          <p v-if="errors.code" class="mt-0.5 text-[11px] text-red-500">{{ errors.code[0] }}</p>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Nama Produk <span class="text-red-500">*</span></label>
          <input
            v-model="form.name"
            type="text"
            placeholder="Samsung Smart TV 43"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            :class="{ 'border-red-400 bg-red-50': errors.name }"
          />
          <p v-if="errors.name" class="mt-0.5 text-[11px] text-red-500">{{ errors.name[0] }}</p>
        </div>
      </div>

      <!-- Row 2: Kategori + Brand -->
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Kategori <span class="text-red-500">*</span></label>
          <select
            v-model="form.category_id"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            :class="{ 'border-red-400 bg-red-50': errors.category_id }"
          >
            <option value="">Pilih Kategori</option>
            <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
          </select>
          <p v-if="errors.category_id" class="mt-0.5 text-[11px] text-red-500">{{ errors.category_id[0] }}</p>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Brand / Merek <span class="text-red-500">*</span></label>
          <select
            v-model="form.brand_id"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            :class="{ 'border-red-400 bg-red-50': errors.brand_id }"
          >
            <option value="">Pilih Brand</option>
            <option v-for="brand in brands" :key="brand.id" :value="brand.id">{{ brand.name }}</option>
          </select>
          <p v-if="errors.brand_id" class="mt-0.5 text-[11px] text-red-500">{{ errors.brand_id[0] }}</p>
        </div>
      </div>

      <!-- Row 3: Tipe/Model + Satuan + Min Stok -->
      <div class="grid grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Tipe / Model <span class="text-red-500">*</span></label>
          <input
            v-model="form.type_model"
            type="text"
            placeholder="UA43T6500"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            :class="{ 'border-red-400 bg-red-50': errors.type_model }"
          />
          <p v-if="errors.type_model" class="mt-0.5 text-[11px] text-red-500">{{ errors.type_model[0] }}</p>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Satuan <span class="text-red-500">*</span></label>
          <input
            v-model="form.unit"
            type="text"
            placeholder="unit"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            :class="{ 'border-red-400 bg-red-50': errors.unit }"
          />
          <p v-if="errors.unit" class="mt-0.5 text-[11px] text-red-500">{{ errors.unit[0] }}</p>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Min. Stok <span class="text-red-500">*</span></label>
          <input
            v-model.number="form.minimum_stock"
            type="number"
            min="0"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            :class="{ 'border-red-400 bg-red-50': errors.minimum_stock }"
          />
          <p v-if="errors.minimum_stock" class="mt-0.5 text-[11px] text-red-500">{{ errors.minimum_stock[0] }}</p>
        </div>
      </div>

      <!-- Row 4: Harga Beli + Harga Jual -->
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Harga Beli (Rp) <span class="text-red-500">*</span></label>
          <input
            v-model.number="form.purchase_price"
            type="number"
            min="0"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            :class="{ 'border-red-400 bg-red-50': errors.purchase_price }"
          />
          <p v-if="errors.purchase_price" class="mt-0.5 text-[11px] text-red-500">{{ errors.purchase_price[0] }}</p>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Harga Jual (Rp) <span class="text-red-500">*</span></label>
          <input
            v-model.number="form.selling_price"
            type="number"
            min="0"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            :class="{ 'border-red-400 bg-red-50': errors.selling_price }"
          />
          <p v-if="errors.selling_price" class="mt-0.5 text-[11px] text-red-500">{{ errors.selling_price[0] }}</p>
        </div>
      </div>

      <!-- Row 5: Deskripsi + Foto (side by side) -->
      <div class="grid grid-cols-2 gap-3">
        <!-- Deskripsi -->
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Deskripsi</label>
          <textarea
            v-model="form.description"
            rows="4"
            placeholder="Catatan atau spesifikasi ringkas produk..."
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 resize-none"
          ></textarea>
        </div>

        <!-- Foto Produk -->
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">
            Foto Produk <span class="font-normal text-slate-400">(opsional)</span>
          </label>
          <input
            ref="fileInputRef"
            type="file"
            accept="image/png,image/jpg,image/jpeg,image/webp"
            class="hidden"
            @change="handleFileChange"
          />

          <!-- Preview state -->
          <div v-if="imagePreview" class="relative rounded-lg border border-slate-200 overflow-hidden h-[90px] bg-slate-50">
            <img :src="imagePreview" alt="Preview" class="w-full h-full object-contain" />
            <div class="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition flex items-center justify-center gap-2">
              <button type="button" @click="showPreviewLightbox = true" class="p-1.5 bg-white/90 rounded-lg text-slate-700 hover:bg-white">
                <Maximize2 :size="14" />
              </button>
              <button type="button" @click="triggerFileInput" class="p-1.5 bg-white/90 rounded-lg text-slate-700 hover:bg-white">
                <Camera :size="14" />
              </button>
              <button v-if="newSelectedFile" type="button" @click="cancelNewImage" class="p-1.5 bg-white/90 rounded-lg text-red-500 hover:bg-white">
                <RotateCcw :size="14" />
              </button>
            </div>
            <!-- New file badge -->
            <div v-if="newSelectedFile" class="absolute top-1 left-1">
              <span class="inline-flex items-center gap-1 rounded-full bg-green-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                <FileCheck :size="10" /> Baru
              </span>
            </div>
          </div>

          <!-- Dropzone state -->
          <div
            v-else
            @click="triggerFileInput"
            @dragover.prevent="isDragging = true"
            @dragleave="isDragging = false"
            @drop.prevent="handleDrop"
            class="h-[90px] rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition gap-1"
            :class="isDragging ? 'border-blue-400 bg-blue-50' : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/50'"
          >
            <Upload :size="18" class="text-slate-400" />
            <span class="text-[11px] text-slate-500 text-center leading-tight px-1">Klik atau seret foto di sini</span>
          </div>

          <!-- Error -->
          <p v-if="errors.image" class="mt-1 text-[11px] text-red-500">{{ errors.image[0] }}</p>

          <!-- File info -->
          <div v-if="newSelectedFile" class="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
            <ImageIcon :size="11" />
            <span class="truncate max-w-[120px]">{{ newSelectedFile.name }}</span>
            <span class="shrink-0">({{ formatFileSize(newSelectedFile.size) }})</span>
          </div>
          <p v-else class="mt-1 text-[11px] text-slate-400">PNG, JPG, JPEG, WEBP · maks 2MB</p>
        </div>
      </div>

      <!-- Info -->
      <p class="text-[11px] text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
        💡 Stok awal otomatis <strong>0</strong>. Tambah stok melalui halaman <strong>Stock In</strong>.
      </p>

      <!-- Actions -->
      <div class="flex justify-end gap-2 pt-1 border-t border-slate-100">
        <button
          type="button"
          @click="emit('close')"
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition active:scale-95"
        >
          Batal
        </button>
        <button
          type="submit"
          :disabled="loading"
          class="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition active:scale-95"
        >
          <span v-if="loading" class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
          {{ loading ? 'Menyimpan...' : (isEdit ? 'Simpan Perubahan' : 'Tambah Produk') }}
        </button>
      </div>
    </form>
  </AppModal>
</template>
