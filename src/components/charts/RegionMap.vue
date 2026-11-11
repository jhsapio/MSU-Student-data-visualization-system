<template>
  <div ref="container" class="region-map" @mouseleave="hovered = null">
    <svg
      :viewBox="REGION_MAP_VIEWBOX"
      class="region-map__svg"
      role="img"
      aria-label="Philippines map by region"
    >
      <path
        v-for="shape in REGION_SHAPES"
        :key="shape.code"
        :d="shape.d"
        :class="[
          'region-map__region',
          `region-map__region--${shape.group}`,
          { 'is-active': hovered?.code === shape.code }
        ]"
        tabindex="0"
        role="link"
        :aria-label="tooltipText(shape.code)"
        @mousemove="onMove(shape.code, $event)"
        @focus="onFocus(shape.code, $event)"
        @blur="hovered = null"
        @click.stop="open(shape.code)"
        @keydown.enter.stop="open(shape.code)"
      />
      <!-- The hovered region's outline, drawn last so neighbors don't cover it -->
      <path
        v-if="hoveredShape"
        :d="hoveredShape.d"
        class="region-map__outline"
      />
    </svg>

    <!-- Follows the cursor (or sits on a keyboard-focused region) -->
    <div
      v-if="hovered"
      class="region-map__tooltip"
      :style="{ left: `${hovered.x}px`, top: `${hovered.y}px` }"
    >
      <q-icon name="place" size="16px" />
      <div>
        <div class="text-weight-bold">{{ regionName(hovered.code) }}</div>
        <div>{{ studentLabel(hovered.code) }}</div>
      </div>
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
// { code, x, y }: the region under the cursor and where to show its tooltip
const hovered = ref(null)
const hoveredShape = computed(() =>
  REGION_SHAPES.find(shape => shape.code === hovered.value?.code)
)

// Keeps the tooltip (about 200px wide, centered on x) inside the map
const TOOLTIP_HALF_WIDTH = 100
function place(code, x, y) {
  const width = container.value.clientWidth
  hovered.value = {
    code,
    x: Math.min(Math.max(x, TOOLTIP_HALF_WIDTH), width - TOOLTIP_HALF_WIDTH),
    y
  }
}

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

function onMove(code, event) {
  const box = container.value.getBoundingClientRect()
  place(code, event.clientX - box.left, event.clientY - box.top)
}

// Keyboard focus: put the tooltip at the region's center
function onFocus(code, event) {
  const box = container.value.getBoundingClientRect()
  const region = event.target.getBoundingClientRect()
  place(
    code,
    region.left + region.width / 2 - box.left,
    region.top + region.height / 2 - box.top
  )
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

/* Island group colors, as on the previous map image */
.region-map__region {
  stroke: #ffffff;
  stroke-width: 0.6;
  cursor: pointer;
  outline: none;
  transition:
    filter 0.15s ease,
    stroke 0.15s ease;
}

.region-map__region--luzon {
  fill: #0000ee;
}

.region-map__region--visayas {
  fill: #ffc000;
}

.region-map__region--mindanao {
  fill: #e60000;
}

.region-map__region.is-active {
  filter: brightness(1.35);
}

.region-map__outline {
  fill: none;
  stroke: #212121;
  stroke-width: 1.2;
  stroke-linejoin: round;
  pointer-events: none;
}

.region-map__tooltip {
  position: absolute;
  z-index: 1;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  max-width: 220px;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(33, 33, 33, 0.92);
  color: #ffffff;
  font-size: 0.8rem;
  line-height: 1.3;
  pointer-events: none;
  transform: translate(-50%, calc(-100% - 12px));
  white-space: normal;
}
</style>
