<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg address-page">
    <!-- HEADER -->
    <div class="row no-wrap items-center justify-between q-mb-lg header-container">
      <div class="col">
        <div class="row items-center q-gutter-sm">
          <q-icon name="location_on" size="32px" class="text-maroon" />
          <h1 class="text-h4 text-weight-bold q-my-none text-grey-9 page-title">
            Address
          </h1>
        </div>
        <div class="text-subtitle1 text-grey-7 q-mt-xs">
          Student population distribution by region. Click a region to view
          its provinces and independent cities.
        </div>
      </div>

      <q-badge color="maroon" text-color="white" class="total-badge col-auto q-ml-md">
        Total: {{ formattedTotal }} students
      </q-badge>
    </div>

    <!-- REGIONS TABLE -->
    <q-card class="shadow-1 report-card border-radius-12">
      <q-card-section>
        <div class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9 q-mb-md">
          <q-icon name="public" class="text-maroon" size="22px" />
          <span>Regions</span>
        </div>

        <div v-if="loading" class="text-center text-grey-6 q-pa-xl">
          Loading...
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
              class="region-row"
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
              <q-td key="studentCount" :props="props" class="text-weight-bold">
                {{ formatNumber(props.row.studentCount) }}
              </q-td>
              <q-td key="percentage" :props="props">
                <div class="row items-center no-wrap justify-end">
                  <span class="q-mr-sm text-weight-medium"
                    >{{ props.row.percentage }}%</span
                  >
                  <div class="mini-bar-track">
                    <div
                      class="mini-bar-fill"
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
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getRegions } from '../data/psgc.js'

const router = useRouter()

const formatNumber = n => n.toLocaleString('en-US')

const loading = ref(true)
const regions = ref([])

onMounted(async () => {
  regions.value = await getRegions()
  loading.value = false
})

const total = computed(() =>
  regions.value.reduce((sum, region) => sum + region.studentCount, 0)
)
const formattedTotal = computed(() => formatNumber(total.value))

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
</style>
