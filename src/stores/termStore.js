import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

// The academic term picked on the Dashboard, shared with the pages that show
// one term's totals, so leaving a page and coming back keeps the choice. It's
// also kept in sessionStorage: it survives a refresh and is cleared with the
// tab, like the login.
const STORAGE_KEY = 'msu-sdvs-selected-term'

function readStored() {
  try {
    return sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export const useTermStore = defineStore('term', () => {
  // A term key such as "2025-2", or null before the terms are known
  const selectedTerm = ref(readStored())

  watch(selectedTerm, term => {
    try {
      if (term) sessionStorage.setItem(STORAGE_KEY, term)
      else sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      // Storage blocked (e.g. private mode): the choice still lasts this visit
    }
  })

  // Keeps the choice if it's one of `terms` (keys, newest first); otherwise
  // (first visit, or that term's records were removed) picks the newest
  function keepValid(terms) {
    if (!terms.includes(selectedTerm.value)) {
      selectedTerm.value = terms[0] ?? null
    }
  }

  return { selectedTerm, keepValid }
})
