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
          <q-breadcrumbs-el :label="region?.name || 'Unknown Region'" />
        </q-breadcrumbs>

        <div class="row items-center q-gutter-sm">
          <q-icon name="map" size="32px" class="text-maroon" />
          <h1 class="text-h4 text-weight-bold q-my-none text-grey-9 page-title">
            {{ region?.name || 'Unknown Region' }}
          </h1>
        </div>
        <div class="text-subtitle1 text-grey-7 q-mt-xs">
          Provinces and independent cities in this region. Click one to drill
          down further.
        </div>
      </div>

      <div
        v-if="region"
        class="col-auto column items-end q-gutter-y-sm q-ml-md"
      >
        <TermSelect />
        <q-badge color="maroon" text-color="white" class="total-badge">
          Total: <AnimatedNumber :value="region.studentCount" /> students
        </q-badge>
        <q-btn
          v-if="canViewStudents && region.studentCount > 0"
          outline
          no-caps
          color="maroon"
          icon="group"
          label="View all students"
          class="header-students-btn"
          @click="openStudents(region, { region: region.code })"
        />
      </div>
    </div>

    <div v-if="loading" class="column items-center text-grey-6 q-pa-xl">
      <q-spinner color="maroon" size="40px" />
      <div class="text-caption q-mt-sm">Loading...</div>
    </div>

    <div v-else-if="!region" class="text-center text-grey-6 q-pa-xl">
      Region not found.
    </div>

    <div
      v-else-if="children.length === 0"
      class="text-center text-grey-6 q-pa-xl"
    >
      No province-level data available yet for this region.
    </div>

    <q-card v-else class="shadow-1 report-card border-radius-12 enter-card">
      <q-card-section>
        <div
          class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9 q-mb-md"
        >
          <q-icon name="account_balance" class="text-maroon" size="22px" />
          <span>Provinces &amp; Independent Cities</span>
          <span class="text-caption text-grey-6 q-ml-sm">{{ summary }}</span>
        </div>

        <q-table
          flat
          bordered
          :rows="rows"
          :columns="columns"
          row-key="code"
          hide-bottom
          :pagination="{ rowsPerPage: 0 }"
          class="custom-table"
        >
          <template #header="props">
            <q-tr :props="props" class="bg-grey-2 text-grey-9">
              <q-th
                v-for="col in props.cols"
                :key="col.name"
                :props="props"
                class="text-weight-bold"
              >
                {{ col.label }}
              </q-th>
            </q-tr>
          </template>

          <template #body="props">
            <q-tr
              :props="props"
              class="division-row row-enter"
              :style="{ '--row': props.rowIndex }"
              @click="goToDivision(props.row.code)"
            >
              <q-td key="name" :props="props">
                <div class="row items-center no-wrap">
                  <q-icon
                    :name="ROW_ICONS[props.row.type]"
                    size="16px"
                    color="maroon"
                    class="q-mr-xs"
                  />
                  <span class="text-weight-medium text-grey-9">{{
                    props.row.name
                  }}</span>
                  <q-badge
                    v-if="ROW_BADGES[props.row.type]"
                    outline
                    color="grey-7"
                    class="q-ml-sm text-caption"
                  >
                    {{ ROW_BADGES[props.row.type] }}
                  </q-badge>
                  <q-icon
                    v-if="ROW_BADGES[props.row.type]"
                    name="info_outline"
                    size="14px"
                    color="grey-5"
                    class="q-ml-xs"
                  >
                    <q-tooltip anchor="top middle" self="bottom middle">
                      No province — sits directly under the region.
                    </q-tooltip>
                  </q-icon>
                </div>
              </q-td>
              <q-td key="studentCount" :props="props">
                <div class="row items-center no-wrap q-gutter-x-sm">
                  <span class="text-weight-bold">{{
                    formatNumber(props.row.studentCount)
                  }}</span>
                  <q-btn
                    v-if="canViewStudents && props.row.studentCount > 0"
                    flat
                    dense
                    no-caps
                    size="sm"
                    color="maroon"
                    icon="group"
                    label="View students"
                    class="view-students-btn"
                    @click.stop="
                      openStudents(props.row, {
                        region: region.code,
                        division: props.row.code
                      })
                    "
                  />
                </div>
              </q-td>
              <q-td key="percentage" :props="props">
                <div class="row items-center no-wrap justify-end">
                  <span class="q-mr-sm text-weight-medium">
                    <AnimatedNumber
                      v-if="props.rowIndex < 15"
                      :value="Number(props.row.percentage)"
                      :format="n => n.toFixed(1) + '%'"
                    />
                    <template v-else>{{ props.row.percentage }}%</template>
                  </span>
                  <div class="mini-bar-track">
                    <div
                      class="mini-bar-fill bar-enter"
                      :style="{
                        width: props.row.percentage + '%',
                        backgroundColor: '#800000'
                      }"
                    ></div>
                  </div>
                </div>
              </q-td>
              <q-td key="action" :props="props" class="text-right">
                <q-icon name="chevron_right" color="grey-6" size="20px" />
              </q-td>
            </q-tr>
          </template>
        </q-table>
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
import StudentListDialog from '../../components/address/StudentListDialog.vue'
import { storeToRefs } from 'pinia'
import TermSelect from '../../components/TermSelect.vue'
import { useStudentAccess } from '../../composables/useStudentAccess'
import { useTermStore } from '../../stores/termStore'
import { getRegion, getRegionChildren } from '../../data/addressData.js'
import AnimatedNumber from '../../components/AnimatedNumber.vue'
import { useEntrance } from '../../composables/useEntrance'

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

// e.g. "6 provinces · 8 municipalities"
const summary = computed(() => {
  const count = type => children.value.filter(c => c.type === type).length
  return [
    plural(count('province'), 'province', 'provinces'),
    plural(count('independent-city'), 'independent city', 'independent cities'),
    plural(count('municipality'), 'municipality', 'municipalities')
  ]
    .filter(part => !part.startsWith('0 '))
    .join(' · ')
})

const ROW_ICONS = {
  province: 'map',
  'independent-city': 'location_city',
  municipality: 'holiday_village'
}
// Provinces need no badge; everything else sits directly under the region.
const ROW_BADGES = {
  'independent-city': 'Independent City',
  municipality: 'Municipality'
}

const loading = ref(true)
const region = ref(null)
const children = ref([])

async function load() {
  loading.value = true
  const regionCode = route.params.region
  const [regionData, childrenData] = await Promise.all([
    getRegion(regionCode),
    getRegionChildren(regionCode)
  ])
  region.value = regionData
  children.value = childrenData
  loading.value = false
}

// Reloads when the term changes (TermSelect, shared with the Dashboard)
const { selectedTerm } = storeToRefs(useTermStore())
watch(() => [route.params.region, selectedTerm.value], load, {
  immediate: true
})

const columns = [
  {
    name: 'name',
    label: 'Province / Independent City',
    field: 'name',
    align: 'left'
  },
  {
    name: 'studentCount',
    label: 'Students',
    field: 'studentCount',
    align: 'left'
  },
  {
    name: 'percentage',
    label: 'Percentage',
    field: 'percentage',
    align: 'right'
  },
  { name: 'action', label: '', field: 'action', align: 'right' }
]

// Real provinces first, then independent cities/municipalities; each group
// ordered by student count (highest first).
const rows = computed(() => {
  const total = region.value?.studentCount || 0
  const groupOf = child => (child.type === 'province' ? 0 : 1)
  return [...children.value]
    .sort((a, b) => groupOf(a) - groupOf(b) || b.studentCount - a.studentCount)
    .map(child => ({
      ...child,
      percentage: total
        ? ((child.studentCount / total) * 100).toFixed(1)
        : '0.0'
    }))
})

function goToDivision(code) {
  router.push({
    name: 'address-division',
    params: { region: route.params.region, division: code }
  })
}
</script>

<style scoped>
.text-maroon {
  color: #800000 !important;
}

.border-radius-12 {
  border-radius: 12px;
}

.report-card {
  background: #ffffff;
  border: 1px solid #eaedf3;
}

.custom-table {
  border-radius: 8px;
  overflow: hidden;
}

.mini-bar-track {
  width: 90px;
  height: 8px;
  background-color: #e5e7eb;
  border-radius: 4px;
  overflow: hidden;
}

.mini-bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.4s ease;
}

.division-row {
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.division-row:hover {
  background-color: #faf0f0;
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
</style>
