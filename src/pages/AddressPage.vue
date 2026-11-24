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
        <div class="row items-center q-gutter-sm">
          <q-icon name="location_on" size="32px" class="text-maroon" />
          <h1 class="text-h4 text-weight-bold q-my-none text-grey-9 page-title">
            Address
          </h1>
        </div>
        <div class="text-subtitle1 text-grey-7 q-mt-xs">
          Student population distribution by region. Click a region to view its
          provinces and independent cities.
        </div>
      </div>

      <div class="col-auto column items-end q-gutter-y-sm q-ml-md">
        <TermSelect />
        <q-badge color="maroon" text-color="white" class="total-badge">
          Total: <AnimatedNumber :value="total" /> students
        </q-badge>
      </div>
    </div>

    <NoDataBanner
      :loading="summaryLoading"
      :error="summaryError"
      :has-data="hasData"
    />

    <!-- SEARCH -->
    <q-select
      v-model="searchSelection"
      :options="searchOptions"
      option-value="code"
      option-label="name"
      use-input
      hide-selected
      hide-dropdown-icon
      input-debounce="200"
      outlined
      bg-color="white"
      label="Search a region, province, city, or municipality"
      :loading="searchLoading"
      class="q-mb-lg search-box"
      @filter="onSearch"
      @update:model-value="goToResult"
    >
      <template #prepend>
        <q-icon name="search" />
      </template>

      <template #option="scope">
        <q-item v-bind="scope.itemProps">
          <q-item-section avatar>
            <q-icon :name="ICONS[scope.opt.type]" color="maroon" />
          </q-item-section>
          <q-item-section>
            <q-item-label class="text-weight-medium">{{
              scope.opt.name
            }}</q-item-label>
            <q-item-label caption>
              {{ TYPE_LABELS[scope.opt.type] }}
              <span v-if="scope.opt.context"> · {{ scope.opt.context }}</span>
            </q-item-label>
          </q-item-section>
          <q-item-section side class="text-weight-bold text-grey-8">
            {{ formatNumber(scope.opt.studentCount) }}
            {{ scope.opt.studentCount === 1 ? 'student' : 'students' }}
          </q-item-section>
        </q-item>
      </template>

      <template #no-option>
        <q-item>
          <q-item-section class="text-grey-6">
            No matching place found.
          </q-item-section>
        </q-item>
      </template>
    </q-select>

    <!-- REGIONS TABLE -->
    <q-card class="shadow-1 report-card border-radius-12 enter-card">
      <q-card-section>
        <div
          class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9 q-mb-md"
        >
          <q-icon name="public" class="text-maroon" size="22px" />
          <span>Regions</span>
        </div>

        <div v-if="loading" class="column items-center text-grey-6 q-pa-xl">
          <q-spinner color="maroon" size="40px" />
          <div class="text-caption q-mt-sm">Loading...</div>
        </div>

        <q-table
          v-else
          flat
          bordered
          :rows="regionRows"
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
              class="region-row row-enter"
              :style="{ '--row': props.rowIndex }"
              @click="goToProvinces(props.row.code)"
            >
              <q-td key="name" :props="props">
                <div class="row items-center no-wrap">
                  <q-icon
                    name="location_on"
                    size="16px"
                    color="maroon"
                    class="q-mr-xs"
                  />
                  <span class="text-weight-medium text-grey-9">{{
                    props.row.name
                  }}</span>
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
                    @click.stop="openStudents(props.row)"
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
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import StudentListDialog from '../components/address/StudentListDialog.vue'
import NoDataBanner from '../components/NoDataBanner.vue'
import TermSelect from '../components/TermSelect.vue'
import { useStudentAccess } from '../composables/useStudentAccess'
import { useTermStore } from '../stores/termStore'
import { getLatestTermSummary } from '../services/studentStatsService'
import {
  getRegions,
  searchPlaces,
  getPlaceRoute,
  PLACE_TYPE_LABELS,
  PLACE_TYPE_ICONS
} from '../data/addressData.js'
import AnimatedNumber from '../components/AnimatedNumber.vue'
import { useEntrance } from '../composables/useEntrance'

const router = useRouter()

// Whether any term has been uploaded (the counts come from its summary)
const hasData = ref(false)
const summaryLoading = ref(true)
const summaryError = ref(false)
getLatestTermSummary()
  .then(summary => {
    hasData.value = !!summary
  })
  .catch(() => {
    summaryError.value = true
  })
  .finally(() => {
    summaryLoading.value = false
  })

// ---- Student list (individual records are hidden from policy makers) ----
// Policy Makers see the lists once an admin approves their access request
const { canSeeStudents: canViewStudents } = useStudentAccess()
const studentsOpen = ref(false)
const studentsPlace = ref(null)
const studentsFilters = ref({})

function openStudents(region) {
  studentsPlace.value = region
  studentsFilters.value = { region: region.code }
  studentsOpen.value = true
}

const formatNumber = n => n.toLocaleString('en-US')

// ---- Entrance: the cards rise in, the total counts up, and the rows come
// in one after another as their bars grow (see .row-enter in app.scss) ----
const page = ref(null)
const { entering } = useEntrance(page)

const loading = ref(true)
const regions = ref([])

// Reloads when the term changes (TermSelect, shared with the Dashboard)
const { selectedTerm } = storeToRefs(useTermStore())
async function load() {
  loading.value = true
  regions.value = await getRegions()
  loading.value = false
}
watch(selectedTerm, load, { immediate: true })

const total = computed(() =>
  regions.value.reduce((sum, region) => sum + region.studentCount, 0)
)

const columns = [
  { name: 'name', label: 'Region', field: 'name', align: 'left' },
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

const regionRows = computed(() =>
  [...regions.value]
    .sort((a, b) => b.studentCount - a.studentCount)
    .map(region => ({
      ...region,
      percentage: total.value
        ? ((region.studentCount / total.value) * 100).toFixed(1)
        : '0.0'
    }))
)

function goToProvinces(code) {
  router.push({ name: 'address-provinces', params: { region: code } })
}

// ---- Search ----
const MAX_RESULTS = 15
const TYPE_LABELS = PLACE_TYPE_LABELS
const ICONS = PLACE_TYPE_ICONS

const searchSelection = ref(null)
const searchOptions = ref([])
const searchLoading = ref(false)

async function onSearch(value, update) {
  const query = value.trim().toLowerCase()
  if (query.length < 2) {
    update(() => {
      searchOptions.value = []
    })
    return
  }

  searchLoading.value = true
  const matches = await searchPlaces(query, MAX_RESULTS)
  searchLoading.value = false

  update(() => {
    searchOptions.value = matches
  })
}

function goToResult(entry) {
  searchSelection.value = null
  if (entry) router.push(getPlaceRoute(entry))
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

.region-row {
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.region-row:hover {
  background-color: #faf0f0;
}

.view-students-btn {
  font-weight: 500;
}
</style>
