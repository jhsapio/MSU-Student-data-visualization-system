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
          <q-breadcrumbs-el :label="region?.name || 'Unknown Region'" />
        </q-breadcrumbs>

        <div class="row items-center q-gutter-sm">
          <q-icon name="location_city" size="32px" class="text-maroon" />
          <h1 class="text-h4 text-weight-bold q-my-none text-grey-9 page-title">
            {{ region?.name || 'Unknown Region' }}
          </h1>
        </div>
        <div class="text-subtitle1 text-grey-7 q-mt-xs">
          Student population distribution by city/municipality. Click a city
          to view its barangays.
        </div>
      </div>

      <q-badge v-if="region" color="maroon" text-color="white" class="total-badge">
        Total: {{ formatNumber(region.population) }} students
      </q-badge>
    </div>

    <div v-if="!region" class="text-center text-grey-6 q-pa-xl">
      Region not found.
    </div>

    <div v-else-if="cities.length === 0" class="text-center text-grey-6 q-pa-xl">
      No city-level data available yet for this region.
    </div>

    <div v-else class="row q-col-gutter-md">
      <!-- DONUT CHART -->
      <div class="col-12 col-md-6">
        <q-card class="shadow-1 report-card border-radius-12 full-height">
          <q-card-section>
            <div class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9 q-mb-md">
              <q-icon name="donut_large" class="text-maroon" size="22px" />
              <span>Cities</span>
            </div>

            <div class="donut-wrap">
              <Doughnut :data="chartData" :options="chartOptions" />
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- CITY LIST -->
      <div class="col-12 col-md-6">
        <q-card class="shadow-1 report-card border-radius-12 full-height">
          <q-card-section>
            <div class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9 q-mb-md">
              <q-icon name="format_list_bulleted" class="text-maroon" size="22px" />
              <span>City Breakdown</span>
            </div>

            <q-list separator>
              <q-item
                v-for="(city, index) in cityRows"
                :key="city.slug"
                clickable
                class="city-item"
                @click="goToBarangays(city.slug)"
              >
                <q-item-section avatar>
                  <div
                    class="color-dot"
                    :style="{ backgroundColor: chartColors[index] }"
                  ></div>
                </q-item-section>
                <q-item-section>
                  <div class="text-weight-medium text-grey-9">{{
                    city.name
                  }}</div>
                  <div class="text-caption text-grey-6"
                    >{{ formatNumber(city.population) }} students ({{
                      city.percentage
                    }}%)</div
                  >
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
  </q-page>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Doughnut } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { getRegionBySlug, getCitiesByRegion } from '../../data/addressData.js'

ChartJS.register(ArcElement, Tooltip, Legend)

const route = useRoute()
const router = useRouter()

const formatNumber = n => n.toLocaleString('en-US')

const region = computed(() => getRegionBySlug(route.params.region))
const cities = computed(() => getCitiesByRegion(route.params.region))

const cityRows = computed(() => {
  const total = cities.value.reduce((sum, city) => sum + city.population, 0)
  return cities.value.map(city => ({
    ...city,
    percentage: total ? ((city.population / total) * 100).toFixed(1) : '0.0'
  }))
})

const chartColors = [
  '#800000',
  '#1976d2',
  '#f57c00',
  '#00897b',
  '#6a1b9a',
  '#c62828'
]

const chartData = computed(() => ({
  labels: cities.value.map(city => city.name),
  datasets: [
    {
      data: cities.value.map(city => city.population),
      backgroundColor: chartColors,
      borderWidth: 0
    }
  ]
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom'
    }
  },
  onClick: (_event, elements) => {
    if (elements.length > 0) {
      const city = cities.value[elements[0].index]
      if (city) goToBarangays(city.slug)
    }
  }
}

function goToBarangays(citySlug) {
  router.push({
    name: 'address-barangays',
    params: { region: route.params.region, city: citySlug }
  })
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

.full-height {
  height: 100%;
}

.donut-wrap {
  height: 320px;
  position: relative;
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
