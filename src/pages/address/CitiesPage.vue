<template>
  <q-page
    ref="page"
    class="bg-grey-2 q-pa-md q-pa-lg-lg address-page"
    :class="{ 'cards-entering': entering }"
  >
    <!-- HEADER -->
    <div
      class="row no-wrap items-center justify-between q-mb-lg header-container"
    >
      <div class="col">
        <q-breadcrumbs class="q-mb-sm breadcrumbs">
          <template #separator>
            <q-icon name="chevron_right" color="grey-5" size="18px" />
          </template>
          <q-breadcrumbs-el
            label="Regions"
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

      <div
        v-if="division"
        class="col-auto column items-end q-gutter-y-sm q-ml-md"
      >
        <TermSelect />
        <q-badge color="maroon" text-color="white" class="total-badge">
          Total: <AnimatedNumber :value="division.studentCount" /> students
        </q-badge>
        <q-btn
          v-if="canViewStudents && division.studentCount > 0"
          outline
          no-caps
          color="maroon"
          icon="group"
          label="View all students"
          class="header-students-btn"
          @click="
            openStudents(division, {
              region: route.params.region,
              division: division.code
            })
          "
        />
      </div>
    </div>

    <div v-if="loading" class="column items-center text-grey-6 q-pa-xl">
      <q-spinner color="maroon" size="40px" />
      <div class="text-caption q-mt-sm">Loading...</div>
    </div>

    <div v-else-if="!division" class="text-center text-grey-6 q-pa-xl">
      Not found.
    </div>

    <!-- PROVINCE (or city with districts): bar chart + list of subdivisions -->
    <div v-else-if="division.hasSubdivisions" class="row q-col-gutter-md">
      <div class="col-12 col-md-7">
        <q-card
          class="shadow-1 report-card border-radius-12 full-height enter-card"
        >
          <q-card-section>
            <div class="row items-center justify-between q-gutter-xs q-mb-md">
              <div
                class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9"
              >
                <q-icon name="bar_chart" class="text-maroon" size="22px" />
                <span>{{ childLabel }}</span>
              </div>

              <div
                v-if="childLabel !== 'Districts'"
                class="row items-center q-gutter-md chart-legend"
              >
                <div class="row items-center q-gutter-xs">
                  <div
                    class="legend-dot"
                    :style="{ backgroundColor: CITY_COLOR }"
                  ></div>
                  <span class="text-caption text-grey-7">City</span>
                </div>
                <div class="row items-center q-gutter-xs">
                  <div
                    class="legend-dot"
                    :style="{ backgroundColor: MUNICIPALITY_COLOR }"
                  ></div>
                  <span class="text-caption text-grey-7">Municipality</span>
                </div>
              </div>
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
        <q-card
          class="shadow-1 report-card border-radius-12 full-height enter-card"
        >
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
              <span class="text-caption text-grey-6 q-ml-sm">{{
                childSummary
              }}</span>
            </div>

            <q-list separator class="child-list">
              <q-item
                v-for="(child, index) in sortedChildren"
                :key="child.code"
                clickable
                class="city-item row-enter"
                :style="{ '--row': index }"
                @click="goToBarangays(child.code)"
              >
                <q-item-section avatar>
                  <div
                    class="rank-badge"
                    :style="{
                      color: barColor(child),
                      backgroundColor: barColor(child) + '1a'
                    }"
                  >
                    {{ index + 1 }}
                  </div>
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
                  <div class="row items-center no-wrap q-gutter-x-xs">
                    <q-btn
                      v-if="canViewStudents && child.studentCount > 0"
                      flat
                      dense
                      no-caps
                      size="sm"
                      color="maroon"
                      icon="group"
                      label="View students"
                      class="view-students-btn"
                      @click.stop="
                        openStudents(child, {
                          region: route.params.region,
                          division: route.params.division,
                          city: child.code
                        })
                      "
                    />
                    <q-icon name="chevron_right" color="grey-6" size="20px" />
                  </div>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- INDEPENDENT CITY / MUNICIPALITY: barangays directly -->
    <q-card v-else class="shadow-1 report-card border-radius-12 enter-card">
      <q-card-section>
        <div
          class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9 q-mb-md"
        >
          <q-icon name="holiday_village" class="text-maroon" size="22px" />
          <span>Barangays</span>
          <span class="text-caption text-grey-6 q-ml-sm">{{
            plural(barangays.length, 'barangay', 'barangays')
          }}</span>
        </div>

        <BarangayTable
          :barangays="barangays"
          :total="division.studentCount"
          :can-view-students="canViewStudents"
          @view-students="
            openStudents(
              { name: `${$event.name}, ${division.name}` },
              {
                region: route.params.region,
                division: division.code,
                barangay: $event.code
              }
            )
          "
        />
      </q-card-section>
    </q-card>

    <StudentListDialog
      v-model="studentsOpen"
      :place="studentsPlace"
      :filters="studentsFilters"
    />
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
import StudentListDialog from '../../components/address/StudentListDialog.vue'
import { storeToRefs } from 'pinia'
import TermSelect from '../../components/TermSelect.vue'
import { useStudentAccess } from '../../composables/useStudentAccess'
import { useTermStore } from '../../stores/termStore'
import {
  getRegion,
  getRegionChildren,
  getProvinceChildren,
  getBarangays
} from '../../data/addressData.js'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)
import AnimatedNumber from '../../components/AnimatedNumber.vue'
import { useEntrance } from '../../composables/useEntrance'

const BAR_HEIGHT = 28
const CITY_COLOR = '#800000'
const MUNICIPALITY_COLOR = '#0891b2'
const TYPE_LABELS = {
  city: 'City',
  municipality: 'Municipality',
  district: 'District'
}

const route = useRoute()

// ---- Entrance: the cards rise in, the total counts up, and the rows come
// in one after another as their bars grow (see .row-enter in app.scss) ----
const page = ref(null)
const { entering } = useEntrance(page)
const router = useRouter()

// ---- Student list (individual records are hidden from policy makers) ----
// Policy Makers see the lists once an admin approves their access request
const { canSeeStudents: canViewStudents } = useStudentAccess()
const studentsOpen = ref(false)
const studentsPlace = ref(null)
const studentsFilters = ref({})

function openStudents(place, filters) {
  studentsPlace.value = place
  studentsFilters.value = filters
  studentsOpen.value = true
}

const formatNumber = n => n.toLocaleString('en-US')

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

// e.g. "1 city · 39 municipalities", or "14 districts" for Manila
const childSummary = computed(() => {
  const count = type => children.value.filter(c => c.type === type).length
  return [
    plural(count('city'), 'city', 'cities'),
    plural(count('district'), 'district', 'districts'),
    plural(count('municipality'), 'municipality', 'municipalities')
  ]
    .filter(part => !part.startsWith('0 '))
    .join(' · ')
})

const loading = ref(true)
// The chart gets its counts just after it's drawn (again after another
// term loads), so its bars grow from 0
const chartGrown = ref(false)
watch(loading, isLoading => {
  chartGrown.value = false
  if (!isLoading) {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        chartGrown.value = true
      })
    )
  }
})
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

// Reloads when the term changes (TermSelect, shared with the Dashboard)
const { selectedTerm } = storeToRefs(useTermStore())
watch(
  () => [route.params.region, route.params.division, selectedTerm.value],
  load,
  {
    immediate: true
  }
)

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

// City/district vs. municipality, in colors distinguishable under all
// forms of color blindness (not a red/green pairing).
const barColor = child =>
  child.type === 'municipality' ? MUNICIPALITY_COLOR : CITY_COLOR

const chartData = computed(() => ({
  labels: sortedChildren.value.map(child => child.name),
  datasets: [
    {
      // 0 for the first frames after loading: the chart animates a change of
      // data, so the bars then grow in view
      data: sortedChildren.value.map(child =>
        chartGrown.value ? child.studentCount : 0
      ),
      backgroundColor: sortedChildren.value.map(barColor),
      hoverBackgroundColor: sortedChildren.value.map(child =>
        child.type === 'municipality' ? '#0e7490' : '#a52a2a'
      ),
      borderRadius: 4,
      barThickness: 18
    }
  ]
}))

const chartOptions = {
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  // Each bar grows a beat after the one above it
  animation: {
    duration: 1000,
    easing: 'easeOutCubic',
    delay: context =>
      context.type === 'data' ? Math.min(context.dataIndex, 15) * 40 : 0
  },
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: context => {
          const child = sortedChildren.value[context.dataIndex]
          const count = context.parsed.x
          const noun = count === 1 ? 'student' : 'students'
          return `${TYPE_LABELS[child.type]} · ${formatNumber(count)} ${noun}`
        }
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

.header-students-btn {
  margin-right: 12px;
}

.view-students-btn {
  font-weight: 500;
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

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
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
