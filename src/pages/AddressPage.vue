<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg address-page">
    <!-- HEADER -->
    <div class="row items-center justify-between q-mb-lg header-container">
      <div>
        <div class="row items-center q-gutter-sm">
          <q-icon name="location_on" size="32px" class="text-maroon" />
          <h1 class="text-h4 text-weight-bold q-my-none text-grey-9 page-title">
            Address
          </h1>
        </div>
        <div class="text-subtitle1 text-grey-7 q-mt-xs">
          Student population distribution by region. Click a region to view
          its cities.
        </div>
      </div>

      <q-badge color="maroon" text-color="white" class="total-badge">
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

        <q-table
          flat
          bordered
          :rows="regionRows"
          :columns="columns"
          row-key="slug"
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
              @click="goToCities(props.row.slug)"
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
              <q-td key="population" :props="props" class="text-weight-bold">
                {{ formatNumber(props.row.population) }}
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
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { regions } from '../data/addressData.js'

const router = useRouter()

const formatNumber = n => n.toLocaleString('en-US')

const total = computed(() =>
  regions.reduce((sum, region) => sum + region.population, 0)
)
const formattedTotal = computed(() => formatNumber(total.value))

const columns = [
  { name: 'name', label: 'Region', field: 'name', align: 'left' },
  {
    name: 'population',
    label: 'Students',
    field: 'population',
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
  [...regions]
    .sort((a, b) => b.population - a.population)
    .map(region => ({
      ...region,
      percentage: ((region.population / total.value) * 100).toFixed(1)
    }))
)

function goToCities(slug) {
  router.push({ name: 'address-cities', params: { region: slug } })
}
</script>

<style scoped>
.text-maroon {
  color: #800000 !important;
}

.total-badge {
  font-size: 0.85rem;
  padding: 6px 14px;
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
