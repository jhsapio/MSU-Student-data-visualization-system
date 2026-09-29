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
          <q-breadcrumbs-el
            :label="division?.name || 'Unknown'"
            :to="{
              name: 'address-division',
              params: {
                region: route.params.region,
                division: route.params.division
              }
            }"
            class="text-maroon"
          />
          <q-breadcrumbs-el :label="city?.name || 'Unknown'" />
        </q-breadcrumbs>

        <div class="row items-center q-gutter-sm">
          <q-icon name="holiday_village" size="32px" class="text-maroon" />
          <h1 class="text-h4 text-weight-bold q-my-none text-grey-9 page-title">
            {{ city?.name || 'Unknown' }}
          </h1>
        </div>
        <div class="text-subtitle1 text-grey-7 q-mt-xs">
          {{ division?.name }}, {{ region?.name }} — student population
          distribution by barangay.
        </div>
      </div>

      <q-badge
        v-if="city"
        color="maroon"
        text-color="white"
        class="total-badge col-auto q-ml-md"
      >
        Total: {{ formatNumber(city.studentCount) }} students
      </q-badge>
    </div>

    <div v-if="loading" class="column items-center text-grey-6 q-pa-xl">
      <q-spinner color="maroon" size="40px" />
      <div class="text-caption q-mt-sm">Loading...</div>
    </div>

    <div v-else-if="!city" class="text-center text-grey-6 q-pa-xl">
      Not found.
    </div>

    <q-card v-else class="shadow-1 report-card border-radius-12">
      <q-card-section>
        <div
          class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9 q-mb-md"
        >
          <q-icon name="holiday_village" class="text-maroon" size="22px" />
          <span>Barangays</span>
          <span class="text-caption text-grey-6 q-ml-sm">{{
            barangays.length === 1 ? '1 barangay' : `${barangays.length} barangays`
          }}</span>
        </div>

        <BarangayTable :barangays="barangays" :total="city.studentCount" />
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import BarangayTable from '../../components/address/BarangayTable.vue'
import {
  getRegion,
  getProvince,
  getCityMunicipality,
  getBarangays
} from '../../data/psgc.js'

const route = useRoute()

const formatNumber = n => n.toLocaleString('en-US')

const loading = ref(true)
const region = ref(null)
const division = ref(null)
const city = ref(null)
const barangays = ref([])

async function load() {
  loading.value = true
  const { region: regionCode, division: divisionCode, city: cityCode } =
    route.params

  const [regionData, divisionData, cityData, barangayData] =
    await Promise.all([
      getRegion(regionCode),
      getProvince(regionCode, divisionCode),
      getCityMunicipality(regionCode, divisionCode, cityCode),
      getBarangays(regionCode, divisionCode, cityCode)
    ])
  region.value = regionData
  division.value = divisionData
  city.value = cityData
  barangays.value = barangayData
  loading.value = false
}

watch(
  () => [route.params.region, route.params.division, route.params.city],
  load,
  { immediate: true }
)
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
</style>
