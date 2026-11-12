<template>
  <div class="age-histogram">
    <div class="age-plot">
      <div class="age-plot__y-axis" :style="{ height: height + 'px' }">
        <span
          v-for="tick in ticks"
          :key="tick"
          :style="{ bottom: (tick / yMax) * 100 + '%' }"
        >
          {{ formatTick(tick) }}
        </span>
      </div>

      <div class="age-plot__area" :style="{ height: height + 'px' }">
        <div
          v-for="tick in ticks"
          :key="tick"
          class="age-gridline"
          :class="{ 'age-gridline--base': tick === 0 }"
          :style="{ bottom: (tick / yMax) * 100 + '%' }"
        ></div>

        <div class="age-plot__bars">
          <div
            v-for="(bar, index) in bars"
            :key="bar.label"
            class="age-bar-wrap"
            :class="{ 'age-bar-wrap--muted': !bar.isCore }"
          >
            <span v-if="bar.showValue" class="age-bar-value">
              {{ formatNumber(bar.value) }}
            </span>
            <div
              class="age-bar"
              :style="{
                height: (grown ? bar.heightPercent : 0) + '%',
                transitionDelay: grown && !hasGrown ? index * 25 + 'ms' : '0ms'
              }"
            >
              <div
                class="age-seg age-seg--female"
                :style="{ height: 100 - bar.malePercent + '%' }"
              ></div>
              <div
                class="age-seg age-seg--male"
                :style="{ height: bar.malePercent + '%' }"
              ></div>
            </div>

            <q-tooltip>
              <div class="text-weight-bold">Age {{ bar.label }}</div>
              <div>
                Male: {{ formatNumber(bar.male) }} ({{
                  bar.malePercent.toFixed(1)
                }}%)
              </div>
              <div>
                Female: {{ formatNumber(bar.female) }} ({{
                  (100 - bar.malePercent).toFixed(1)
                }}%)
              </div>
              <div>
                Total: {{ formatNumber(bar.value) }} ·
                {{ bar.sharePercent.toFixed(1) }}% of students
              </div>
            </q-tooltip>
          </div>
        </div>
      </div>
    </div>

    <div class="age-x-labels">
      <span v-for="bar in bars" :key="bar.label">{{ bar.label }}</span>
    </div>
    <div class="age-axis-title">Age</div>

    <div class="age-legend">
      <span class="age-legend__item">
        <span class="age-legend__swatch age-seg--male"></span>
        Male
      </span>
      <span class="age-legend__item">
        <span class="age-legend__swatch age-seg--female"></span>
        Female
      </span>
      <span class="age-legend__item age-legend__item--note">
        Ages {{ coreRange[0] }}–{{ coreRange[1] }} highlighted
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { CORE_AGE_RANGE, isCoreAge } from '../../data/ageData'

const props = defineProps({
  // [{ label, age, value, male }] — see src/data/ageData.js
  groups: { type: Array, required: true },
  height: { type: Number, default: 220 },
  // 'peak' labels only the tallest bar; 'all' labels every bar
  valueLabels: { type: String, default: 'peak' },
  coreRange: { type: Array, default: () => CORE_AGE_RANGE },
  // The bars sit at 0 until true, then rise left to right (the dashboard
  // waits until the card is seen); other pages draw them right away
  grown: { type: Boolean, default: true }
})

// After the first rise, later changes (another term) move every bar at once
const hasGrown = ref(false)
watch(
  () => props.grown,
  grown => {
    if (grown) setTimeout(() => (hasGrown.value = true), 1200)
  },
  { immediate: true }
)

const formatNumber = n => n.toLocaleString('en-US')
const formatTick = n => (n >= 1000 ? n / 1000 + 'k' : n)

// Rounds a raw step up to 1/2/5 × 10^n so gridlines land on round numbers
const niceStep = raw => {
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 5, 10].find(m => m * magnitude >= raw) * magnitude
}

const maxValue = computed(() => Math.max(0, ...props.groups.map(g => g.value)))
const step = computed(() => niceStep(Math.max(maxValue.value / 4, 1)))

// Leave headroom above the tallest bar for its value label
const yMax = computed(() => {
  const top = Math.max(Math.ceil(maxValue.value / step.value), 1) * step.value
  return maxValue.value / top > 0.9 ? top + step.value : top
})

const ticks = computed(() =>
  Array.from(
    { length: Math.round(yMax.value / step.value) + 1 },
    (_, i) => i * step.value
  )
)

const bars = computed(() => {
  const total = props.groups.reduce((sum, g) => sum + g.value, 0)
  const peakIndex = props.groups.findIndex(g => g.value === maxValue.value)
  return props.groups.map((group, i) => ({
    ...group,
    female: group.value - group.male,
    heightPercent: (group.value / yMax.value) * 100,
    malePercent: group.value ? (group.male / group.value) * 100 : 0,
    sharePercent: total ? (group.value / total) * 100 : 0,
    isCore: isCoreAge(group, props.coreRange),
    showValue: props.valueLabels === 'all' || i === peakIndex
  }))
})
</script>

<style scoped>
.age-histogram {
  --y-axis-width: 32px;
}

.age-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px 16px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid #e2e4e9;
  font-size: 12px;
  color: #6b7280;
  font-weight: 600;
}

.age-legend__item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.age-legend__item--note {
  font-weight: 500;
  color: #9ca3af;
}

.age-legend__swatch {
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

.age-plot {
  display: flex;
}

.age-plot__y-axis {
  position: relative;
  width: var(--y-axis-width);
  flex-shrink: 0;
}

.age-plot__y-axis span {
  position: absolute;
  right: 6px;
  transform: translateY(50%);
  font-size: 10px;
  color: #9ca3af;
  font-variant-numeric: tabular-nums;
}

.age-plot__area {
  position: relative;
  flex: 1;
}

.age-gridline {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px dashed #e2e4e9;
}

.age-gridline--base {
  border-top: 1px solid #d1d5db;
}

.age-plot__bars {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  gap: 2px;
}

.age-bar-wrap {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  cursor: default;
}

.age-bar-value {
  font-size: 10px;
  color: #374151;
  font-weight: 700;
  margin-bottom: 4px;
  white-space: nowrap;
}

.age-bar {
  width: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 3px 3px 0 0;
  overflow: hidden;
  transition:
    height 0.7s cubic-bezier(0.2, 0.7, 0.2, 1),
    opacity 0.15s;
}

@media (prefers-reduced-motion: reduce) {
  .age-bar {
    transition: none;
  }
}

.age-bar-wrap--muted .age-bar {
  opacity: 0.4;
}

.age-bar-wrap:hover .age-bar {
  opacity: 1;
  filter: brightness(1.08);
}

.age-seg {
  width: 100%;
  transition: height 0.3s;
}

.age-seg--male {
  background: var(--color-male);
}

.age-seg--female {
  background: var(--color-female);
}

.age-x-labels {
  display: flex;
  gap: 2px;
  margin-top: 6px;
  margin-left: var(--y-axis-width);
}

.age-x-labels span {
  flex: 1;
  min-width: 0;
  text-align: center;
  font-size: 11px;
  color: #6b7280;
  font-weight: 600;
}

.age-axis-title {
  margin-left: var(--y-axis-width);
  text-align: center;
  font-size: 11px;
  color: #9ca3af;
  margin-top: 2px;
}

@media (max-width: 599px) {
  .age-bar-value {
    display: none;
  }

  .age-x-labels span {
    font-size: 9px;
  }
}
</style>
