<script setup>
/**
 * ToastNotification.vue
 * Popup sukses / error yang muncul di tengah layar lalu auto-dismiss.
 * Props:
 *   - show: Boolean
 *   - type: 'success' | 'error'
 *   - title: String
 *   - message: String
 * Emits: close
 */
import { watch, onUnmounted } from 'vue'
import { CheckCircle2, XCircle, X } from 'lucide-vue-next'

const props = defineProps({
  show: { type: Boolean, default: false },
  type: { type: String, default: 'success' }, // 'success' | 'error'
  title: { type: String, default: '' },
  message: { type: String, default: '' },
  autoDismiss: { type: Number, default: 4000 }, // ms, 0 = no auto-dismiss
})

const emit = defineEmits(['close'])

let timer = null

watch(() => props.show, (val) => {
  if (val && props.autoDismiss > 0) {
    clearTimeout(timer)
    timer = setTimeout(() => emit('close'), props.autoDismiss)
  }
})

onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0 scale-90"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-90"
    >
      <div
        v-if="show"
        class="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
        @click.self="emit('close')"
      >
        <div
          class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 flex flex-col items-center gap-4"
          :class="type === 'success' ? 'ring-1 ring-emerald-200' : 'ring-1 ring-red-200'"
        >
          <!-- Icon -->
          <div
            class="h-16 w-16 rounded-full flex items-center justify-center"
            :class="type === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'"
          >
            <CheckCircle2 v-if="type === 'success'" :size="36" />
            <XCircle v-else :size="36" />
          </div>

          <!-- Text -->
          <div class="text-center">
            <h3 class="text-base font-bold" :class="type === 'success' ? 'text-emerald-800' : 'text-red-800'">
              {{ title || (type === 'success' ? 'Berhasil!' : 'Gagal!') }}
            </h3>
            <p class="text-sm text-slate-600 mt-1 leading-relaxed">{{ message }}</p>
          </div>

          <!-- Close -->
          <button
            @click="emit('close')"
            class="w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition"
            :class="type === 'success'
              ? 'bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800'
              : 'bg-red-600 text-white hover:bg-red-700 active:bg-red-800'"
          >
            Tutup
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
