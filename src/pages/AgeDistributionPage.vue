<template>
  <q-page class="bg-grey-2 q-pa-md">
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="Age Distribution" />
    </q-breadcrumbs>

    <div class="text-h5 text-weight-bold">Age Distribution</div>
    <div class="text-subtitle2 text-grey-7">
      Student population breakdown by age and gender ·
      {{ formatNumber(stats.total) }} students
    </div>

    <div class="row q-col-gutter-md q-mt-md">
      <div v-for="tile in statTiles" :key="tile.label" class="col-6 col-md-3">
        <q-card class="age-page-card stat-tile">
          <div class="stat-tile__label">{{ tile.label }}</div>
          <div class="stat-tile__value">{{ tile.value }}</div>
          <div class="stat-tile__sub">{{ tile.sub }}</div>
        </q-card>
      </div>
    </div>

    <q-card class="age-page-card q-mt-md">
      <q-card-section>
        <div class="card-title">Students by Age and Gender</div>
        <AgeHistogram :groups="ageGroups" :height="300" value-labels="all" />
      </q-card-section>
    </q-card>

    <q-card class="age-page-card q-mt-md">
      <q-card-section>
        <div class="card-title">Breakdown by Age</div>
        <q-table
          flat
          dense
          :rows="tableRows"
          :columns="columns"
          row-key="label"
          :pagination="{ rowsPerPage: 0 }"
          hide-pagination
          :table-row-class-fn="rowClass"
        />
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { computed } from 'vue'
import {
  ageGroups,
  CORE_AGE_RANGE,
  getAgeStats,
  isCoreAge,
  shareOf
} from '../data/ageData'
import AgeHistogram from '../components/charts/AgeHistogram.vue'

const formatNumber = n => n.toLocaleString('en-US')
const formatPercent = n => n.toFixed(1) + '%'

const stats = computed(() => getAgeStats(ageGroups))

const [coreMin, coreMax] = CORE_AGE_RANGE

const statTiles = computed(() => [
  {
    label: 'Median Age',
    value: stats.value.median,
    sub: 'half of students are this age or younger'
  },
  {
    label: 'Most Common Age',
    value: stats.value.mode,
    sub: `${formatNumber(Math.max(...ageGroups.map(g => g.value)))} students`
  },
  {
    label: `Ages ${coreMin}–${coreMax}`,
    value: formatPercent(stats.value.coreShare),
    sub: 'typical college age'
  },
  {
    label: `Ages ${coreMax + 3} and Above`,
    value: formatPercent(shareOf(ageGroups, g => g.age >= coreMax + 3)),
    sub: 'older / returning students'
  }
])

// Adds female count, share of all students, and running (cumulative) share
const tableRows = computed(() => {
  let cumulative = 0
  return ageGroups.map(group => {
    cumulative += group.value
    return {
      ...group,
      female: group.value - group.male,
      share: (group.value / stats.value.total) * 100,
      cumulativeShare: (cumulative / stats.value.total) * 100,
      isCore: isCoreAge(group)
    }
  })
})

const columns = [
  { name: 'label', label: 'Age', field: 'label', align: 'left' },
  {
    name: 'male',
    label: 'Male',
    field: 'male',
    align: 'right',
    format: formatNumber
  },
  {
    name: 'female',
    label: 'Female',
    field: 'female',
    align: 'right',
    format: formatNumber
  },
  {
    name: 'value',
    label: 'Total',
    field: 'value',
    align: 'right',
    format: formatNumber
  },
  {
    name: 'share',
    label: '% of Students',
    field: 'share',
    align: 'right',
    format: formatPercent
  },
  {
    name: 'cumulativeShare',
    label: 'Cumulative %',
    field: 'cumulativeShare',
    align: 'right',
    format: formatPercent
  }
]

const rowClass = row => (row.isCore ? 'age-row--core' : '')
</script>

<style scoped>
.age-page-card {
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
}

.card-title {
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 8px;
}

.stat-tile {
  height: 100%;
  padding: 16px;
}

.stat-tile__label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.stat-tile__value {
  margin-top: 6px;
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1;
  color: #1f3c88;
  font-variant-numeric: tabular-nums;
}

.stat-tile__sub {
  margin-top: 6px;
  font-size: 0.75rem;
  color: #9ca3af;
}

:deep(.q-table td) {
  font-variant-numeric: tabular-nums;
}

:deep(.age-row--core) {
  background: #eef2ff;
}
</style>
