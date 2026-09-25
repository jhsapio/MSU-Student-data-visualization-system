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
            :to="{ name: 'address-cities', params: { region: route.params.region } }"
            class="text-maroon"
          />
          <q-breadcrumbs-el :label="city?.name || 'Unknown City'" />
        </q-breadcrumbs>

        <div class="row items-center q-gutter-sm">
          <q-icon name="holiday_village" size="32px" class="text-maroon" />
          <h1 class="text-h4 text-weight-bold q-my-none text-grey-9 page-title">
            {{ city?.name || 'Unknown City' }}
          </h1>
        </div>
        <div class="text-subtitle1 text-grey-7 q-mt-xs">
          {{ region?.name }} — student population distribution by barangay.
        </div>
      </div>

      <q-badge v-if="city" color="maroon" text-color="white" class="total-badge">
        Total: {{ formatNumber(city.population) }} students
      </q-badge>
    </div>

    <div v-if="!city" class="text-center text-grey-6 q-pa-xl">
      City not found.
    </div>

    <!-- BARANGAYS TABLE -->
    <q-card v-else class="shadow-1 report-card border-radius-12">
      <q-card-section>
        <div class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9 q-mb-md">
          <q-icon name="holiday_village" class="text-maroon" size="22px" />
          <span>Barangays</span>
        </div>

        <q-table
          flat
          bordered
          :rows="barangayRows"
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
            <q-tr :props="props">
              <q-td key="name" :props="props">
                <div class="row items-center no-wrap">
                  <q-icon
                    name="holiday_village"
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
            </q-tr>
          </template>
        </q-table>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import {
  getRegionBySlug,
  getCityBySlug,
  getBarangaysByCity
} from '../../data/addressData.js'

const route = useRoute()

const formatNumber = n => n.toLocaleString('en-US')

const region = computed(() => getRegionBySlug(route.params.region))
const city = computed(() =>
  getCityBySlug(route.params.region, route.params.city)
)
const barangays = computed(() =>
  getBarangaysByCity(route.params.region, route.params.city)
)

const columns = [
  { name: 'name', label: 'Barangay', field: 'name', align: 'left' },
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
  }
]

const barangayRows = computed(() => {
  const total = city.value?.population || 0
  return barangays.value.map(barangay => ({
    ...barangay,
    percentage: total ? ((barangay.population / total) * 100).toFixed(1) : '0.0'
  }))
})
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

</style>
