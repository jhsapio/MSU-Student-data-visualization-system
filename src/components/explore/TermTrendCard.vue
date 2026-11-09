<template>
  <q-card class="dash-card">
    <q-inner-loading :showing="loading" color="maroon" />
    <div class="dash-card__header row items-start justify-between">
      <div>
        <div class="dash-card__title">Trend across terms</div>
        <div class="dash-card__subtitle">
          Same filters, last {{ trend.length }} terms
        </div>
      </div>
      <q-select
        :model-value="span"
        :options="TERM_SPANS"
        emit-value
        map-options
        dense
        outlined
        options-dense
        label="Terms"
        class="span-select"
        @update:model-value="emit('update:span', $event)"
      />
    </div>

    <div class="trend" role="img" :aria-label="trendAriaLabel">
      <div
        v-for="point in trend"
        :key="point.key"
        class="trend__col"
        :class="{ 'trend__col--current': point.key === currentTerm }"
      >
        <span class="trend__value">{{ formatNumber(point.count) }}</span>
        <div class="trend__track">
          <div
            class="trend__bar"
            :style="{ height: point.heightPercent + '%' }"
          ></div>
        </div>
        <span class="trend__label">{{ point.shortLabel }}</span>
      </div>
    </div>
  </q-card>
</template>

<script setup>
// Columns of how many students match the filters in each term, within a
// chosen span of terms. Used by Custom Search and the Off Sem Students page.
import { computed } from 'vue'
import { TERM_SPANS, lastTerms, shortTermLabel } from '../../utils/termSpan'

const props = defineProps({
  // Every term's count, oldest first (see countByTerm() in studentData.js)
  counts: { type: Array, required: true },
  loading: { type: Boolean, default: false },
  // The filtered term, highlighted
  currentTerm: { type: String, default: null },
  // How many terms to show (see utils/termSpan.js)
  span: { type: Number, required: true }
})

const emit = defineEmits(['update:span'])

const formatNumber = n => n.toLocaleString('en-US')

const trend = computed(() => {
  const shown = lastTerms(props.counts, props.span)
  const max = Math.max(1, ...shown.map(point => point.count))
  return shown.map(point => ({
    ...point,
    shortLabel: shortTermLabel(point.key),
    heightPercent: (point.count / max) * 100
  }))
})

const trendAriaLabel = computed(() =>
  trend.value
    .map(point => `${point.label}: ${formatNumber(point.count)}`)
    .join(', ')
)
</script>

<style scoped>
.span-select {
  min-width: 150px;
}

.trend {
  display: flex;
  align-items: stretch;
  gap: 8px;
  height: 240px;
}

.trend__col {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.trend__track {
  display: flex;
  flex: 1;
  align-items: flex-end;
  width: 100%;
  max-width: 44px;
}

.trend__bar {
  width: 100%;
  min-height: 2px;
  border-radius: 4px 4px 0 0;
  background: #d9b3b3;
}

.trend__col--current .trend__bar {
  background: var(--msu-maroon);
}

.trend__value {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

.trend__label {
  font-size: 0.7rem;
  color: var(--text-muted);
  text-align: center;
}

.trend__col--current .trend__label {
  font-weight: 600;
  color: var(--text-strong);
}
</style>
