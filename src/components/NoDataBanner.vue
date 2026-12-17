<template>
  <!-- Shown by the dashboards before any upload, or when the uploaded
       summaries can't be read -->
  <q-banner
    v-if="!loading && (error || !hasData)"
    rounded
    class="q-mb-md"
    :class="error ? 'bg-red-1 text-red-10' : 'bg-amber-1 text-brown-9'"
  >
    <template #avatar>
      <q-icon
        :name="error ? 'error_outline' : 'info'"
        :color="error ? 'negative' : 'amber-9'"
      />
    </template>
    <template v-if="error">
      Couldn't load the student data. Check your connection and refresh the
      page.
    </template>
    <template v-else>
      No student data has been uploaded yet, so every count here is 0.
      <template v-if="canUpload">
        Upload a file on <strong>Upload Data</strong> to fill it in.
      </template>
      <template v-else>ICTC uploads the student data files.</template>
    </template>
    <template v-if="!error && canUpload" #action>
      <q-btn flat no-caps color="maroon" label="Upload Data" to="/upload" />
    </template>
  </q-banner>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../stores/authStore'

defineProps({
  loading: { type: Boolean, default: false },
  error: { type: Boolean, default: false },
  hasData: { type: Boolean, default: false }
})

const authStore = useAuthStore()
const canUpload = computed(() => authStore.can('uploadData'))
</script>
