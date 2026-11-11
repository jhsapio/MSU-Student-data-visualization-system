<template>
  <q-select
    v-model="selectedTerm"
    :options="options"
    emit-value
    map-options
    :disable="!options.length"
    :placeholder="options.length ? undefined : 'No uploaded term'"
    dense
    outlined
    options-dense
    bg-color="white"
    class="term-select"
    aria-label="Academic term"
  >
    <template #prepend>
      <q-icon name="event" size="18px" />
    </template>
  </q-select>
</template>

<script setup>
// The academic term picker for pages that show one term's totals. It shares
// the Dashboard's choice (stores/termStore.js), so changing it here changes
// it there too.
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useTermStore } from '../stores/termStore'
import { getUploadedTerms } from '../services/studentStatsService'

const termStore = useTermStore()
const { selectedTerm } = storeToRefs(termStore)

// The uploaded terms, newest first
const options = ref([])
getUploadedTerms()
  .then(terms => {
    options.value = terms.map(term => ({ label: term.label, value: term.key }))
    termStore.keepValid(terms.map(term => term.key))
  })
  .catch(() => {})
</script>

<style scoped>
.term-select {
  min-width: 220px;
}
</style>
