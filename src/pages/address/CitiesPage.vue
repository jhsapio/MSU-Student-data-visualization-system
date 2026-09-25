<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg address-page">
    <!-- HEADER -->
    <div class="row items-center justify-between q-mb-lg header-container">
      <div>
        <q-breadcrumbs class="q-mb-sm breadcrumbs">
          <template #separator>
            <q-icon name="chevron_right" color="grey-5" size="18px" />
          </template>
          <q-breadcrumbs-el
            label="Address"
            icon="location_on"
            :to="{ name: 'address' }"
            class="text-maroon"
          />
          <q-breadcrumbs-el
            :label="region?.name || 'Unknown Region'"
            :to="{
              name: 'address-provinces',
              params: { region: route.params.region }
            }"
            class="text-maroon"
          />
          <q-breadcrumbs-el :label="division?.name || 'Unknown'" />
        </q-breadcrumbs>

        <div class="row items-center q-gutter-sm">
          <q-icon
            :name="division?.hasSubdivisions ? 'map' : 'location_city'"
            size="32px"
            class="text-maroon"
          />
          <h1 class="text-h4 text-weight-bold q-my-none text-grey-9 page-title">
            {{ division?.name || 'Unknown' }}
          </h1>
        </div>
        <div class="text-subtitle1 text-grey-7 q-mt-xs">
          {{ subtitle }}
        </div>
      </div>

      <q-badge
        v-if="division"
        color="maroon"
        text-color="white"
        class="total-badge"
      >
        Total: {{ formatNumber(division.studentCount) }} students
      </q-badge>
    </div>

    <div v-if="loading" class="text-center text-grey-6 q-pa-xl">
      Loading...
    </div>

    <div v-else-if="!division" class="text-center text-grey-6 q-pa-xl">
      Not found.
    </div>

    <!-- PROVINCE (or city with districts): donut + list of subdivisions -->
    <div v-else-if="division.hasSubdivisions" class="row q-col-gutter-md">
      <div class="col-12 col-md-6">
        <q-card class="shadow-1 report-card border-radius-12 full-height">
          <q-card-section>
            <div
              class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9 q-mb-md"
            >
              <q-icon name="donut_large" class="text-maroon" size="22px" />
              <span>{{ childLabel }}</span>
            </div>

            <div class="donut-wrap">
              <Doughnut :data="chartData" :options="chartOptions" />
            </div>
            <div
              v-if="sortedChildren.length > TOP_N"
              class="text-caption text-grey-6 text-center q-mt-sm"
            >
              Showing the top {{ TOP_N }}; the rest are grouped as "Others".
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-6">
        <q-card class="shadow-1 report-card border-radius-12 full-height">
          <q-card-section>
            <div
              class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9 q-mb-md"
            >
              <q-icon
                name="format_list_bulleted"
                class="text-maroon"
                size="22px"
              />
              <span>{{ childLabel }} Breakdown</span>
            </div>

            <q-list separator class="child-list">
              <q-item
                v-for="(child, index) in sortedChildren"
                :key="child.code"
                clickable
                class="city-item"
                @click="goToBarangays(child.code)"
              >
                <q-item-section avatar>
                  <div
                    class="color-dot"
                    :style="{
                      backgroundColor:
                        index < TOP_N ? CHART_COLORS[index] : OTHERS_COLOR
                    }"
                  ></div>
                </q-item-section>
                <q-item-section>
                  <div class="text-weight-medium text-grey-9">{{
                    child.name
                  }}</div>
                  <div class="text-caption text-grey-6">
                    {{ TYPE_LABELS[child.type] }} ·
                    {{ formatNumber(child.studentCount) }} students ({{
                      percentOf(child.studentCount)
                    }}%)
                  </div>
                </q-item-section>
                <q-item-section side>
                  <q-icon name="chevron_right" color="grey-6" size="20px" />
                </q-item-section>
              </q-item>
            </q-list>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- INDEPENDENT CITY / MUNICIPALITY: barangays directly -->
    <q-card v-else class="shadow-1 report-card border-radius-12">
      <q-card-section>
        <div
          class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9 q-mb-md"
        >
          <q-icon name="holiday_village" class="text-maroon" size="22px" />
          <span>Barangays</span>
        </div>

        <BarangayTable
          :barangays="barangays"
          :total="division.studentCount"
        />
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Doughnut } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import BarangayTable from '../../components/address/BarangayTable.vue'
import {
  getRegion,
  getRegionChildren,
  getProvinceChildren,
  getBarangays
} from '../../data/psgc.js'

ChartJS.register(ArcElement, Tooltip, Legend)

const TOP_N = 8
const CHART_COLORS = [
  '#800000',
  '#1976d2',
  '#f57c00',
  '#00897b',
  '#6a1b9a',
  '#c62828',
  '#fbc02d',
  '#5d4037'
]
const OTHERS_COLOR = '#bdbdbd'
const TYPE_LABELS = {
  city: 'City',
  municipality: 'Municipality',
  district: 'District'
}

const route = useRoute()
const router = useRouter()

const formatNumber = n => n.toLocaleString('en-US')

const loading = ref(true)
const region = ref(null)
const division = ref(null)
const children = ref([])
const barangays = ref([])

async function load() {
  loading.value = true
  const regionCode = route.params.region
  const code = route.params.division

  const [regionData, regionChildren] = await Promise.all([
    getRegion(regionCode),
    getRegionChildren(regionCode)
  ])
  region.value = regionData
  division.value = regionChildren.find(c => c.code === code) || null
  children.value = []
  barangays.value = []

  if (division.value?.hasSubdivisions) {
    children.value = await getProvinceChildren(regionCode, code)
  } else if (division.value) {
    barangays.value = await getBarangays(regionCode, null, code)
  }
  loading.value = false
}

watch(() => [route.params.region, route.params.division], load, {
  immediate: true
})

const childLabel = computed(() =>
  division.value?.type === 'independent-city'
    ? 'Districts'
    : 'Cities & Municipalities'
)

const subtitle = computed(() => {
  if (!division.value) return ''
  if (division.value.hasSubdivisions) {
    return `Student population by ${childLabel.value.toLowerCase()}. Click one to view its barangays.`
  }
  return 'Student population distribution by barangay.'
})

const sortedChildren = computed(() =>
  [...children.value].sort((a, b) => b.studentCount - a.studentCount)
)

function percentOf(count) {
  const total = division.value?.studentCount || 0
  return total ? ((count / total) * 100).toFixed(1) : '0.0'
}

const chartSlices = computed(() => {
  const top = sortedChildren.value.slice(0, TOP_N)
  const rest = sortedChildren.value.slice(TOP_N)
  const slices = top.map((child, index) => ({
    label: child.name,
    value: child.studentCount,
    color: CHART_COLORS[index],
    code: child.code
  }))
  if (rest.length > 0) {
    slices.push({
      label: `Others (${rest.length})`,
      value: rest.reduce((sum, child) => sum + child.studentCount, 0),
      color: OTHERS_COLOR,
      code: null
    })
  }
  return slices
})

const chartData = computed(() => ({
  labels: chartSlices.value.map(slice => slice.label),
  datasets: [
    {
      data: chartSlices.value.map(slice => slice.value),
      backgroundColor: chartSlices.value.map(slice => slice.color),
      borderWidth: 0
    }
  ]
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom' }
  },
  onClick: (_event, elements) => {
    if (elements.length === 0) return
    const slice = chartSlices.value[elements[0].index]
    if (slice?.code) goToBarangays(slice.code)
  }
}

function goToBarangays(cityCode) {
  router.push({
    name: 'address-barangays',
    params: {
      region: route.params.region,
      division: route.params.division,
      city: cityCode
    }
  })
}
</script>

<style scoped>
.text-maroon {
  color: #800000 !important;
}

.total-badge {
  font-size: 1rem;
  padding: 8px 16px;
  margin-right: 12px;
}

.border-radius-12 {
  border-radius: 12px;
}

.report-card {
  background: #ffffff;
  border: 1px solid #eaedf3;
}

.full-height {
  height: 100%;
}

.donut-wrap {
  height: 360px;
  position: relative;
}

.child-list {
  max-height: 420px;
  overflow-y: auto;
}

.color-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
}

.city-item {
  border-radius: 8px;
}

.city-item:hover {
  background-color: #faf0f0;
}
</style>
