<template>
  <div class="pie-chart">
    <div ref="plotEl" class="pie-chart__plot" @mouseleave="hovered = null">
      <svg
        :viewBox="`0 0 ${size} ${size}`"
        class="pie-chart__svg"
        role="img"
        :aria-label="ariaLabel"
      >
        <circle
          v-if="arcs.length === 1"
          :cx="center"
          :cy="center"
          :r="radius"
          :fill="arcs[0].color"
          class="pie-chart__slice"
          @mousemove="onHover($event, arcs[0])"
          @click="onSelect(arcs[0])"
        />
        <template v-else>
          <path
            v-for="arc in arcs"
            :key="arc.label"
            :d="arc.path"
            :fill="arc.color"
            class="pie-chart__slice"
            :class="{
              'pie-chart__slice--dim': hovered && hovered.label !== arc.label
            }"
            @mousemove="onHover($event, arc)"
            @click="onSelect(arc)"
          />
        </template>
      </svg>

      <div
        v-if="hovered"
        class="pie-chart__tooltip"
        :style="{ left: tooltipPos.x + 'px', top: tooltipPos.y + 'px' }"
      >
        <div class="pie-chart__tooltip-title">
          <span
            class="pie-chart__swatch"
            :style="{ background: hovered.color }"
          ></span>
          {{ hovered.label }}
        </div>
        <div>
          {{ formatNumber(hovered.value) }} students · {{ hovered.percent }}%
        </div>
      </div>
    </div>

    <ul class="pie-chart__legend">
      <li
        v-for="arc in arcs"
        :key="arc.label"
        class="pie-chart__legend-item"
        @mouseenter="hovered = arc"
        @mouseleave="hovered = null"
        @click="onSelect(arc)"
      >
        <span
          class="pie-chart__swatch"
          :style="{ background: arc.color }"
        ></span>
        <span class="pie-chart__legend-label">{{ arc.label }}</span>
        <span class="pie-chart__legend-value">
          {{ formatNumber(arc.value) }} ({{ arc.percent }}%)
        </span>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  // [{ label: String, value: Number }]
  slices: { type: Array, required: true },
  ariaLabel: { type: String, default: 'Pie chart' }
})

// Emits the original slice object when a slice or legend item is clicked.
// The folded "Other" slice has no single source slice, so it isn't emitted.
const emit = defineEmits(['select'])

// Fixed categorical order — slice N always gets hue N, never cycled.
// A 9th+ slice is folded into "Other" rather than given a generated hue.
const PALETTE = [
  '#2a78d6',
  '#eb6834',
  '#1baf7a',
  '#eda100',
  '#e87ba4',
  '#008300',
  '#4a3aa7',
  '#e34948'
]
const OTHER_COLOR = '#9ca3af'

const size = 160
const center = size / 2
const radius = size / 2 - 2

const plotEl = ref(null)
const hovered = ref(null)
const tooltipPos = ref({ x: 0, y: 0 })

const formatNumber = n => n.toLocaleString('en-US')

const foldedSlices = computed(() => {
  if (props.slices.length <= PALETTE.length) return props.slices
  const kept = props.slices.slice(0, PALETTE.length - 1)
  const rest = props.slices.slice(PALETTE.length - 1)
  return [
    ...kept,
    { label: 'Other', value: rest.reduce((s, d) => s + d.value, 0) }
  ]
})

const arcs = computed(() => {
  const total = foldedSlices.value.reduce((s, d) => s + d.value, 0) || 1
  let angle = -Math.PI / 2
  return foldedSlices.value.map((slice, i) => {
    const sweep = (slice.value / total) * Math.PI * 2
    const start = angle
    const end = angle + sweep
    angle = end
    const x1 = center + radius * Math.cos(start)
    const y1 = center + radius * Math.sin(start)
    const x2 = center + radius * Math.cos(end)
    const y2 = center + radius * Math.sin(end)
    const largeArc = sweep > Math.PI ? 1 : 0
    return {
      slice,
      label: slice.label,
      value: slice.value,
      percent: ((slice.value / total) * 100).toFixed(1),
      color: slice.label === 'Other' ? OTHER_COLOR : PALETTE[i],
      path: `M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`
    }
  })
})

function onHover(event, arc) {
  const box = plotEl.value.getBoundingClientRect()
  tooltipPos.value = {
    x: event.clientX - box.left + 12,
    y: event.clientY - box.top + 12
  }
  hovered.value = arc
}

function onSelect(arc) {
  if (props.slices.includes(arc.slice)) emit('select', arc.slice)
}
</script>

<style scoped>
.pie-chart {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.pie-chart__plot {
  position: relative;
  width: 100%;
  max-width: 160px;
}

.pie-chart__svg {
  display: block;
  width: 100%;
  height: auto;
}

.pie-chart__slice {
  stroke: #ffffff;
  stroke-width: 2px;
  stroke-linejoin: round;
  cursor: pointer;
  transition: opacity 0.15s;
}

.pie-chart__slice--dim {
  opacity: 0.35;
}

.pie-chart__tooltip {
  position: absolute;
  z-index: 2;
  pointer-events: none;
  white-space: nowrap;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  padding: 6px 10px;
  font-size: 12px;
  color: #374151;
}

.pie-chart__tooltip-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}

.pie-chart__legend {
  list-style: none;
  margin: 0;
  padding: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.pie-chart__legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #374151;
  cursor: pointer;
}

.pie-chart__swatch {
  width: 10px;
  height: 10px;
  border-radius: 2px;
  flex-shrink: 0;
}

.pie-chart__legend-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pie-chart__legend-value {
  color: #6b7280;
  font-variant-numeric: tabular-nums;
}
</style>
