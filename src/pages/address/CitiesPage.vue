<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg address-page">
    <!-- HEADER -->
    <div class="row no-wrap items-center justify-between q-mb-lg header-container">
      <div class="col">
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
        class="total-badge col-auto q-ml-md"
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

    <!-- PROVINCE (or city with districts): bar chart + list of subdivisions -->
    <div v-else-if="division.hasSubdivisions" class="row q-col-gutter-md">
      <div class="col-12 col-md-7">
        <q-card class="shadow-1 report-card border-radius-12 full-height">
          <q-card-section>
            <div
              class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9 q-mb-md"
            >
              <q-icon name="bar_chart" class="text-maroon" size="22px" />
              <span>{{ childLabel }}</span>
            </div>

            <div class="bar-scroll">
              <div class="bar-wrap" :style="{ height: chartHeight + 'px' }">
                <Bar :data="chartData" :options="chartOptions" />
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-5">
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
                  <div class="rank-badge">{{ index + 1 }}</div>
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
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip
} from 'chart.js'
import BarangayTable from '../../components/address/BarangayTable.vue'
import {
  getRegion,
  getRegionChildren,
  getProvinceChildren,
  getBarangays
} from '../../data/psgc.js'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)

const BAR_HEIGHT = 28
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

// Every bar gets its own row, so the chart grows with the number of
// subdivisions and scrolls inside its card instead of squeezing bars.
const chartHeight = computed(() =>
  Math.max(240, sortedChildren.value.length * BAR_HEIGHT + 40)
)

const chartData = computed(() => ({
  labels: sortedChildren.value.map(child => child.name),
  datasets: [
    {
      data: sortedChildren.value.map(child => child.studentCount),
      backgroundColor: '#800000',
      hoverBackgroundColor: '#a52a2a',
      borderRadius: 4,
      barThickness: 18
    }
  ]
}))

const chartOptions = {
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: context => `${formatNumber(context.parsed.x)} students`
      }
    }
  },
  scales: {
    x: { beginAtZero: true, ticks: { precision: 0 } },
    y: { ticks: { autoSkip: false } }
  },
  onHover: (event, elements) => {
    event.native.target.style.cursor = elements.length ? 'pointer' : 'default'
  },
  onClick: (_event, elements) => {
    if (elements.length === 0) return
    const child = sortedChildren.value[elements[0].index]
    if (child) goToBarangays(child.code)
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

.bar-scroll {
  max-height: 480px;
  overflow-y: auto;
}

.bar-wrap {
  position: relative;
}

.child-list {
  max-height: 480px;
  overflow-y: auto;
}

.rank-badge {
  min-width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #faf0f0;
  color: #800000;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.city-item {
  border-radius: 8px;
}

.city-item:hover {
  background-color: #faf0f0;
}
</style>
