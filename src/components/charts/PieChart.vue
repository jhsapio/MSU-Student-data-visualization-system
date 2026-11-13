<template>
  <div class="pie-chart" :class="`pie-chart--${layout}`">
    <div ref="plotEl" class="pie-chart__plot" @mouseleave="hovered = null">
      <svg
        :viewBox="`0 0 ${size} ${size}`"
        class="pie-chart__svg"
        role="img"
        :aria-label="ariaLabel"
      >
        <circle
          v-if="arcs.length === 1 && sweep === 1"
          :cx="center"
          :cy="center"
          :r="(radius + innerRadius) / 2"
          fill="none"
          :stroke="arcs[0].color"
          :stroke-width="radius - innerRadius"
          class="pie-chart__ring"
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

      <div class="pie-chart__center">
        <div class="pie-chart__center-value">
          <template v-if="centerValue !== null">{{ centerValue }}</template>
          <AnimatedNumber v-else :value="total" :start="grown" />
        </div>
        <div class="pie-chart__center-label">{{ centerLabel }}</div>
      </div>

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
        :class="{
          'pie-chart__legend-item--dim': hovered && hovered.label !== arc.label
        }"
        :title="arc.slice.fullLabel || arc.label"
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
          {{ formatNumber(arc.value) }}
          <span class="pie-chart__legend-percent">{{ arc.percent }}%</span>
        </span>
        <span
          v-if="showChange && arc.change"
          class="pie-chart__legend-change"
          :class="{ 'pie-chart__legend-change--down': arc.change.diff < 0 }"
          title="Change from previous semester"
        >
          {{ arc.change.diff < 0 ? '▼' : '▲' }} {{ arc.change.percent }}%
        </span>
        <span v-if="layout === 'side'" class="pie-chart__legend-chevron">
          ›
        </span>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import AnimatedNumber from '../AnimatedNumber.vue'

const props = defineProps({
  // [{ label: String, value: Number }]
  slices: { type: Array, required: true },
  ariaLabel: { type: String, default: 'Pie chart' },
  // Optional hex base color. When set, slices are shades of this color
  // (darkest first) instead of the categorical palette.
  color: { type: String, default: null },
  centerLabel: { type: String, default: 'students' },
  // Overrides the number in the donut's center (defaults to the total).
  centerValue: { type: [String, Number], default: null },
  // 'stacked' puts the legend under the donut; 'side' puts it beside it
  // as a table of clickable rows (stacks again on narrow screens).
  layout: { type: String, default: 'stacked' },
  // Show each slice's change vs. its `previousValue` in the legend.
  showChange: { type: Boolean, default: false },
  // The donut sits empty until true, then opens clockwise from the top while
  // the center counts up (a page waits until the chart is seen); left true,
  // it's drawn whole right away
  grown: { type: Boolean, default: true }
})

// How far round the slices are drawn: 0 (none) to 1 (the whole donut)
const sweep = ref(props.grown ? 1 : 0)
const SWEEP_TIME = 900
let frame = 0

function openDonut() {
  cancelAnimationFrame(frame)
  const reducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  if (reducedMotion) {
    sweep.value = 1
    return
  }
  const start = performance.now()
  const step = now => {
    const progress = Math.min(1, (now - start) / SWEEP_TIME)
    // Fast at first, easing into the full circle
    sweep.value = 1 - Math.pow(1 - progress, 3)
    if (progress < 1) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}

watch(
  () => props.grown,
  grown => {
    if (grown && sweep.value < 1) openDonut()
  }
)
onBeforeUnmount(() => cancelAnimationFrame(frame))

// Emits the original slice object when a slice or legend item is clicked.
// The folded "Other" slice has no single source slice, so it isn't emitted.
const emit = defineEmits(['select'])

// Fixed categorical order — slice N always gets hue N, never cycled.
// In palette mode a 9th+ slice is folded into "Other" rather than given a
// generated hue; single-color mode shows every slice as its own shade.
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

// Lightest shade is the base color mixed this far toward white.
const MAX_TINT = 0.72

const size = 160
const center = size / 2
const radius = size / 2 - 2
const innerRadius = radius * 0.62

const plotEl = ref(null)
const hovered = ref(null)
const tooltipPos = ref({ x: 0, y: 0 })

const formatNumber = n => n.toLocaleString('en-US')

const parseHex = hex => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex || '')
  if (!m) return null
  const h =
    m[1].length === 3
      ? m[1]
          .split('')
          .map(c => c + c)
          .join('')
      : m[1]
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))
}

// Mixes an [r, g, b] color toward white by `amount` (0–1).
const tint = (rgb, amount) =>
  '#' +
  rgb
    .map(c =>
      Math.round(c + (255 - c) * amount)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')

const foldedSlices = computed(() => {
  if (props.color || props.slices.length <= PALETTE.length) return props.slices
  const kept = props.slices.slice(0, PALETTE.length - 1)
  const rest = props.slices.slice(PALETTE.length - 1)
  return [
    ...kept,
    { label: 'Other', value: rest.reduce((s, d) => s + d.value, 0) }
  ]
})

const colors = computed(() => {
  const base = parseHex(props.color)
  const count = foldedSlices.value.filter(s => s.label !== 'Other').length
  return foldedSlices.value.map((slice, i) => {
    if (slice.label === 'Other') return OTHER_COLOR
    if (!base) return PALETTE[i]
    const step = count > 1 ? Math.min(0.2, MAX_TINT / (count - 1)) : 0
    return tint(base, i * step)
  })
})

const total = computed(() =>
  foldedSlices.value.reduce((s, d) => s + d.value, 0)
)

const point = (r, angle) => [
  center + r * Math.cos(angle),
  center + r * Math.sin(angle)
]

const arcs = computed(() => {
  const sum = total.value || 1
  let angle = -Math.PI / 2
  return foldedSlices.value.map((slice, i) => {
    // Scaled by how far the donut has opened (`sweep` above)
    const angleSweep = (slice.value / sum) * Math.PI * 2 * sweep.value
    const start = angle
    const end = angle + angleSweep
    angle = end
    const [x1, y1] = point(radius, start)
    const [x2, y2] = point(radius, end)
    const [x3, y3] = point(innerRadius, end)
    const [x4, y4] = point(innerRadius, start)
    const largeArc = angleSweep > Math.PI ? 1 : 0
    const prev = slice.previousValue
    return {
      slice,
      label: slice.label,
      value: slice.value,
      percent: ((slice.value / sum) * 100).toFixed(1),
      color: colors.value[i],
      change: prev
        ? {
            diff: slice.value - prev,
            percent: Math.abs(((slice.value - prev) / prev) * 100).toFixed(1)
          }
        : null,
      path:
        `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} ` +
        `L ${x3} ${y3} ` +
        `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x4} ${y4} Z`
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
  gap: 16px;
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

.pie-chart__ring {
  cursor: pointer;
}

.pie-chart__slice--dim {
  opacity: 0.35;
}

.pie-chart__center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  text-align: center;
}

.pie-chart__center-value {
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.1;
  color: #1f2937;
  font-variant-numeric: tabular-nums;
}

.pie-chart__center-label {
  font-size: 0.7rem;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.04em;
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
  gap: 6px;
}

.pie-chart__legend-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12px;
  line-height: 1.35;
  color: #374151;
  cursor: pointer;
  transition: opacity 0.15s;
}

.pie-chart__legend-item--dim {
  opacity: 0.45;
}

.pie-chart__swatch {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  flex-shrink: 0;
}

.pie-chart__legend-item .pie-chart__swatch {
  margin-top: 3px;
}

.pie-chart__legend-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
}

.pie-chart__legend-value {
  flex-shrink: 0;
  font-weight: 600;
  color: #374151;
  font-variant-numeric: tabular-nums;
}

.pie-chart__legend-percent {
  display: inline-block;
  min-width: 3.2em;
  text-align: right;
  font-weight: 400;
  color: #9ca3af;
}

.pie-chart__legend-change {
  flex-shrink: 0;
  min-width: 4.2em;
  text-align: right;
  font-size: 0.85em;
  font-weight: 600;
  color: #16a34a;
  font-variant-numeric: tabular-nums;
}

.pie-chart__legend-change--down {
  color: #dc2626;
}

.pie-chart__legend-chevron {
  flex-shrink: 0;
  font-size: 1.25em;
  line-height: 1;
  color: #9ca3af;
}

/* Side layout: donut on the left, legend as a table of rows on the right */
.pie-chart--side {
  flex-direction: row;
  gap: 40px;
}

.pie-chart--side .pie-chart__plot {
  max-width: 180px;
  flex-shrink: 0;
  margin: 12px 0 12px 16px;
}

.pie-chart--side .pie-chart__center-value {
  font-size: 1.75rem;
}

.pie-chart--side .pie-chart__legend {
  flex: 1;
  min-width: 0;
  gap: 4px;
}

.pie-chart--side .pie-chart__legend-item {
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 14px;
  transition:
    opacity 0.15s,
    background 0.15s;
}

.pie-chart--side .pie-chart__legend-item:hover {
  background: #f3f4f6;
}

.pie-chart--side .pie-chart__legend-item .pie-chart__swatch {
  width: 12px;
  height: 12px;
  margin-top: 0;
}

.pie-chart--side .pie-chart__legend-label {
  -webkit-line-clamp: 1;
  line-clamp: 1;
}

@media (max-width: 599px) {
  .pie-chart--side {
    flex-direction: column;
    gap: 16px;
  }

  .pie-chart--side .pie-chart__plot {
    max-width: 180px;
    margin: 8px 0;
  }

  .pie-chart--side .pie-chart__legend-item {
    padding: 6px 8px;
    font-size: 13px;
  }
}
</style>
