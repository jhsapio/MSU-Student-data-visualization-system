<template>
  <q-card class="dash-card">
    <div class="dash-card__header row items-start justify-between">
      <div>
        <div class="dash-card__title">
          Breakdown by {{ currentDimension.label.toLowerCase() }}
        </div>
        <div class="dash-card__subtitle">
          {{ breakdownSubtitle }}
        </div>
      </div>
      <q-select
        v-model="chosenDimension"
        :options="DIMENSIONS"
        option-value="key"
        option-label="label"
        emit-value
        map-options
        dense
        outlined
        options-dense
        label="Break down by"
        class="dimension-select"
      />
    </div>

    <div class="breakdown">
      <div
        v-for="bar in breakdown.bars"
        :key="bar.label"
        class="breakdown__row"
      >
        <span class="breakdown__label" :title="bar.label">
          {{ bar.label }}
        </span>
        <div class="breakdown__track">
          <div
            class="breakdown__fill"
            :style="{ width: bar.widthPercent + '%' }"
          >
            <div
              class="breakdown__seg swatch--male"
              :style="{ width: bar.malePercent + '%' }"
            ></div>
            <div class="breakdown__seg swatch--female"></div>
          </div>
        </div>
        <span class="breakdown__value">
          {{ formatNumber(bar.count) }}
        </span>
        <q-tooltip>
          <div class="text-weight-bold">{{ bar.label }}</div>
          {{ formatNumber(bar.count) }} students ·
          {{ percent(bar.count, students.length) }}<br />
          Male {{ formatNumber(bar.male) }} · Female
          {{ formatNumber(bar.count - bar.male) }}
        </q-tooltip>
      </div>
      <div v-if="breakdown.hidden" class="breakdown__more">
        + {{ breakdown.hidden }} more with
        {{ formatNumber(breakdown.hiddenCount) }} students
      </div>
    </div>

    <div class="dash-card__footer legend">
      <span class="legend__item">
        <span class="swatch swatch--male"></span>
        Male
      </span>
      <span class="legend__item">
        <span class="swatch swatch--female"></span>
        Female
      </span>
    </div>
  </q-card>
</template>

<script setup>
// Bars of the students grouped by a chosen dimension (college, program,
// year level, ...), each split by sex. Used by Custom Search and the Off
// Sem Students page.
import { computed, ref } from 'vue'
import { homeLabel, yearLevelLabel } from '../../data/studentExport'

const props = defineProps({
  // The students to group
  students: { type: Array, required: true },
  // The page's filters (see createFilters() in src/data/studentData.js),
  // which pick the default dimension
  filters: { type: Object, required: true }
})

const formatNumber = n => n.toLocaleString('en-US')
const percent = (part, whole) =>
  whole ? `${((part / whole) * 100).toFixed(1)}%` : '0%'

// `ordered` dimensions keep their natural order; the rest sort by count
const DIMENSIONS = [
  {
    key: 'college',
    label: 'College',
    value: student => student.collegeLabel
  },
  {
    key: 'department',
    label: 'Department',
    value: student => student.departmentLabel
  },
  {
    key: 'program',
    label: 'Program',
    value: student => `${student.programLabel} · ${student.departmentLabel}`
  },
  {
    key: 'yearLevel',
    label: 'Year level',
    value: yearLevelLabel,
    order: student => student.yearLevel
  },
  {
    key: 'age',
    label: 'Age',
    value: student => (student.age >= 30 ? '30+' : String(student.age)),
    order: student => student.age
  },
  { key: 'sex', label: 'Sex', value: student => student.sex },
  { key: 'region', label: 'Region', value: student => student.regionName },
  {
    key: 'division',
    label: 'Province / city',
    value: student => student.divisionName
  },
  { key: 'city', label: 'City / municipality', value: homeLabel }
]
const MAX_BARS = 12

// Until the user picks one, break down by the level below the most
// specific academic filter
const chosenDimension = ref(null)
const defaultDimension = computed(() => {
  const { college, department, program } = props.filters
  if (program) return 'yearLevel'
  if (department) return 'program'
  if (college) return 'department'
  return 'college'
})
const currentDimension = computed(() =>
  DIMENSIONS.find(
    d => d.key === (chosenDimension.value ?? defaultDimension.value)
  )
)

const breakdown = computed(() => {
  const dimension = currentDimension.value
  const groups = new Map()
  for (const student of props.students) {
    const label = dimension.value(student)
    const group = groups.get(label) ?? {
      label,
      count: 0,
      male: 0,
      order: dimension.order?.(student) ?? 0
    }
    group.count++
    if (student.sex === 'Male') group.male++
    groups.set(label, group)
  }

  const sorted = [...groups.values()].sort((a, b) =>
    dimension.order ? a.order - b.order : b.count - a.count
  )
  const shown = sorted.slice(0, MAX_BARS)
  const hidden = sorted.slice(MAX_BARS)
  const max = Math.max(1, ...shown.map(group => group.count))

  return {
    bars: shown.map(group => ({
      ...group,
      widthPercent: (group.count / max) * 100,
      malePercent: (group.male / group.count) * 100
    })),
    hidden: hidden.length,
    hiddenCount: hidden.reduce((sum, group) => sum + group.count, 0)
  }
})

const breakdownSubtitle = computed(() => {
  const { bars, hidden } = breakdown.value
  const count = bars.length + hidden
  const noun = count === 1 ? 'group' : 'groups'
  return hidden
    ? `Top ${bars.length} of ${count} ${noun}`
    : `${count} ${noun}, split by sex`
})
</script>

<style scoped>
.dimension-select {
  min-width: 190px;
}

.swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

.swatch--male {
  background: var(--color-male);
}

.swatch--female {
  background: var(--color-female);
}

.breakdown {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.breakdown__row {
  display: grid;
  grid-template-columns: minmax(90px, 220px) 1fr 56px;
  align-items: center;
  gap: 10px;
}

.breakdown__label {
  overflow: hidden;
  font-size: 0.85rem;
  color: var(--text-body);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.breakdown__track {
  height: 14px;
  border-radius: 4px;
  background: var(--track-bg);
  overflow: hidden;
}

.breakdown__fill {
  display: flex;
  height: 100%;
}

.breakdown__seg {
  height: 100%;
}

.breakdown__seg.swatch--female {
  flex: 1;
}

.breakdown__value {
  font-size: 0.85rem;
  font-weight: 600;
  text-align: right;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

.breakdown__more {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.legend {
  display: flex;
  gap: 16px;
}

.legend__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

@media (max-width: 599px) {
  .breakdown__row {
    grid-template-columns: 100px 1fr 48px;
  }
}
</style>
