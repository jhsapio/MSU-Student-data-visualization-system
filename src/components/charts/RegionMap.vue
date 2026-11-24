<template>
  <div ref="container" class="region-map" @mouseleave="hovered = null">
    <svg
      :viewBox="REGION_MAP_VIEWBOX"
      class="region-map__svg"
      role="img"
      aria-label="Philippines map by region"
    >
      <defs>
        <linearGradient id="region-map-pin-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ff3b3b" />
          <stop offset="1" stop-color="#b00000" />
        </linearGradient>
      </defs>

      <!-- The sea: moving onto it clears the hover -->
      <rect
        width="100%"
        height="100%"
        fill="transparent"
        @mouseenter="hovered = null"
      />

      <path
        v-for="shape in REGION_SHAPES"
        :key="shape.code"
        :d="shape.d"
        :class="['region-map__region', { 'is-active': hovered === shape.code }]"
        :style="{ fill: regionFill(shape.code) }"
        tabindex="0"
        role="link"
        :aria-label="tooltipText(shape.code)"
        @mouseenter="hovered = shape.code"
        @focus="hovered = shape.code"
        @blur="hovered = null"
        @click.stop="open(shape.code)"
        @keydown.enter.stop="open(shape.code)"
      />

      <!-- Drawn last, over every region: the hovered region's outline and
           the pin that drops onto it (keyed so it drops again each time) -->
      <g v-if="hoveredShape" :key="hoveredShape.code" class="region-map__hover">
        <path :d="hoveredShape.d" class="region-map__outline" />
        <g
          :transform="`translate(${hoveredShape.pin.join(' ')}) scale(${PIN_SCALE})`"
        >
          <ellipse class="region-map__ring" rx="7" ry="2.4" />
          <ellipse
            class="region-map__ring region-map__ring--late"
            rx="7"
            ry="2.4"
          />
          <g class="region-map__pin">
            <!-- A teardrop whose tip is at (0, 0) -->
            <path
              d="M0 0C-2 -5.5 -9 -10.5 -9 -17A9 9 0 1 1 9 -17C9 -10.5 2 -5.5 0 0Z"
              fill="url(#region-map-pin-fill)"
              stroke="#ffffff"
              stroke-width="1.6"
            />
            <circle
              cy="-17"
              r="5.6"
              fill="none"
              stroke="#ffffff"
              stroke-width="1"
            />
            <circle cy="-17" r="3.9" fill="#ffffff" />
          </g>
        </g>
      </g>
    </svg>

    <!-- Sits just above the pin -->
    <div v-if="hoveredShape" class="region-map__tooltip" :style="tooltipStyle">
      <div class="text-weight-bold">{{ regionName(hoveredShape.code) }}</div>
      <div>{{ studentLabel(hoveredShape.code) }}</div>
    </div>

    <!-- What the shades mean -->
    <div class="region-map__legend" aria-hidden="true">
      <span class="region-map__legend-none" />
      <span class="region-map__legend-text">None</span>
      <span class="region-map__legend-text q-ml-sm">Fewer</span>
      <span class="region-map__legend-scale" :style="legendStyle" />
      <span class="region-map__legend-text">More</span>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getRegions } from '../../data/psgc'
import { REGION_MAP_VIEWBOX, REGION_SHAPES } from '../../data/phRegionShapes'

const props = defineProps({
  // Students per PSGC region code (a term summary's `places`)
  counts: { type: Object, default: () => ({}) }
})

const router = useRouter()
const container = ref(null)
// The PSGC code of the region under the cursor (or keyboard focus)
const hovered = ref(null)
const hoveredShape = computed(() =>
  REGION_SHAPES.find(shape => shape.code === hovered.value)
)

// The pin is drawn 26 units tall, then scaled up to be easy to see
const PIN_SCALE = 1.4
const PIN_HEIGHT = 26 * PIN_SCALE
// The viewBox width, in map units
const MAP_WIDTH = Number(REGION_MAP_VIEWBOX.split(' ')[2])
// Keeps the tooltip (about 200px wide, centered on the pin) inside the map
const TOOLTIP_HALF_WIDTH = 100

const tooltipStyle = computed(() => {
  const width = container.value?.clientWidth ?? MAP_WIDTH
  const scale = width / MAP_WIDTH
  const [x, y] = hoveredShape.value.pin
  const left = Math.min(
    Math.max(x * scale, TOOLTIP_HALF_WIDTH),
    width - TOOLTIP_HALF_WIDTH
  )
  return { left: `${left}px`, top: `${(y - PIN_HEIGHT) * scale}px` }
})

// Region names from the same PSGC list as the Address pages
const names = ref({})
onMounted(async () => {
  const regions = await getRegions().catch(() => [])
  names.value = Object.fromEntries(regions.map(r => [r.code, r.name]))
})

const regionName = code => names.value[code] ?? 'Region'
const formatNumber = n => n.toLocaleString('en-US')
const studentLabel = code => {
  const count = props.counts[code] ?? 0
  return `${formatNumber(count)} ${count === 1 ? 'student' : 'students'}`
}
const tooltipText = code => `${regionName(code)}: ${studentLabel(code)}`

// ---- Shading: light red (few students) → red → blood red (the most) ----
// Regions with no students are gray. The shade follows the logarithm of the
// count, since one region usually holds most students: on a straight scale
// every other region would look the same light red. Three stops keep the
// middle a vivid red instead of a muddy blend of the two ends.
const NONE_COLOR = '#e4e4e4'
const STOPS = [
  [255, 228, 228], // the fewest students (very pale red)
  [255, 190, 190], // pale red
  [255, 140, 140], // light red
  [250, 80, 80], // salmon red
  [229, 20, 20], // red
  [185, 0, 0], // crimson
  [140, 0, 0], // deep red
  [95, 0, 0] // the most students (blood red)
]

const maxCount = computed(() =>
  Math.max(0, ...REGION_SHAPES.map(shape => props.counts[shape.code] ?? 0))
)

function mix(t) {
  const scaled = Math.min(Math.max(t, 0), 1) * (STOPS.length - 1)
  const i = Math.min(Math.floor(scaled), STOPS.length - 2)
  const local = scaled - i
  const rgb = STOPS[i].map((from, c) =>
    Math.round(from + (STOPS[i + 1][c] - from) * local)
  )
  return `rgb(${rgb.join(', ')})`
}

function regionFill(code) {
  const count = props.counts[code] ?? 0
  if (!count || !maxCount.value) return NONE_COLOR
  const t =
    maxCount.value === 1 ? 1 : Math.log(count) / Math.log(maxCount.value)
  return mix(t)
}

const legendStyle = {
  background: `linear-gradient(to right, ${STOPS.map(rgb => `rgb(${rgb.join(', ')})`).join(', ')})`
}

function open(code) {
  router.push({ name: 'address-provinces', params: { region: code } })
}
</script>

<style scoped>
.region-map {
  position: relative;
  width: 100%;
  max-width: 280px;
  margin: 0 auto;
}

.region-map__svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

/* Each region's shade is set from its student count (regionFill) */
.region-map__region {
  stroke: #ffffff;
  stroke-width: 0.6;
  cursor: pointer;
  outline: none;
  transition: filter 0.15s ease;
}

.region-map__region.is-active {
  filter: brightness(0.85);
}

.region-map__legend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 8px;
}

.region-map__legend-text {
  font-size: 0.75rem;
  color: #6b7280;
}

.region-map__legend-none {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: #e4e4e4;
}

.region-map__legend-scale {
  width: 90px;
  height: 10px;
  border-radius: 5px;
}

.region-map__hover {
  pointer-events: none;
}

.region-map__outline {
  fill: none;
  stroke: #212121;
  stroke-width: 1.2;
  stroke-linejoin: round;
}

/* The pin drops in and settles with a small bounce */
.region-map__pin {
  filter: drop-shadow(0 1.5px 1.5px rgba(0, 0, 0, 0.45));
  animation: region-map-pin-drop 0.45s cubic-bezier(0.3, 1.6, 0.5, 1) both;
}

@keyframes region-map-pin-drop {
  from {
    transform: translateY(-14px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

/* Rings spread out from the pin's tip */
.region-map__ring {
  fill: none;
  stroke: #b00000;
  stroke-width: 1;
  transform-box: fill-box;
  transform-origin: center;
  animation: region-map-ring 1.6s ease-out infinite;
}

.region-map__ring--late {
  animation-delay: 0.8s;
}

@keyframes region-map-ring {
  from {
    transform: scale(0.3);
    opacity: 0.9;
  }
  to {
    transform: scale(1.6);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .region-map__pin,
  .region-map__ring {
    animation: none;
  }
}

.region-map__tooltip {
  position: absolute;
  z-index: 1;
  max-width: 220px;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(33, 33, 33, 0.92);
  color: #ffffff;
  font-size: 0.8rem;
  line-height: 1.3;
  text-align: center;
  pointer-events: none;
  transform: translate(-50%, calc(-100% - 6px));
}
</style>
