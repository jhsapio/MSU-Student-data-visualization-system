<!-- <template>
  <sidebar />
  <q-page class="q-pa-xl">
    <div class="text-h5">Dashboard</div>
    <div class="text-caption text-grey q-mb-lg">
      Welcome, {{ authStore.user?.displayName }} ({{ authStore.role }})
    </div>
  </q-page>
</template>

<script setup>
import { useAuthStore } from '../stores/authStore.js'
import Sidebar from '../components/Layout/Sidebar.vue'

const authStore = useAuthStore()
</script> -->

<template>
  <q-page class="bg-grey-2 q-pa-md">
    <!-- Header -->
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h4 text-weight-bold">
          Student Population Dashboard
        </div>

        <div class="text-subtitle2 text-grey-7">
          Mindanao State University Student Data Visualization System
        </div>
      </div>

      <q-btn color="primary" label="Admin Panel" to="/Admin" />
    </div>

    <div class="text-caption text-grey q-mb-lg">
      Welcome, {{ authStore.user?.displayName }} ({{ authStore.role }})
    </div>

    <div class="row q-col-gutter-md">
      <div class="col-12">
        <q-card class="dashboard-card stat-card full-width-card">
          <q-card-section class="row items-center justify-between no-wrap">
            <div class="stat-content">
              <div class="text-caption text-grey-7">Total Students</div>
              <div class="text-caption text-positive q-mt-sm">+12% from last term</div>
            </div>

            <div class="stat-value">0</div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Filter Section -->

    <q-card class="q-mt-lg">
      <q-card-section>
        <div class="text-h6 q-mb-md"> Filters </div>

        <div class="row q-col-gutter-md">
          <div class="col-md-3 col-12">
            <q-select outlined label="Academic Year" />
          </div>

          <div class="col-md-3 col-12">
            <q-select outlined label="College" />
          </div>

          <div class="col-md-3 col-12">
            <q-select outlined label="Department" />
          </div>

          <div class="col-md-3 col-12">
            <q-select outlined label="Program" />
          </div>
        </div>
      </q-card-section>
    </q-card>

    <!-- Charts -->

    <div class="row q-col-gutter-md q-mt-lg">
      <div class="col-12 col-lg-6">
        <q-card>
          <q-card-section>
            <div class="text-h6"> Students by College </div>

            <div class="chart-placeholder"> Bar Chart </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-lg-6">
        <q-card>
          <q-card-section>
            <div class="text-h6"> Students by Department </div>

            <div class="chart-placeholder"> Horizontal Bar Chart </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-lg-6">
        <q-card>
          <q-card-section>
            <div class="text-h6"> Gender Distribution </div>

            <div class="chart-placeholder"> Pie Chart </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-lg-6">
        <q-card>
          <q-card-section>
            <div class="text-h6"> Student Status </div>

            <div class="chart-placeholder"> Doughnut Chart </div>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { useAuthStore } from '../stores/authStore.js'

const authStore = useAuthStore()
</script>

<style scoped>
.dashboard-card {
  border-radius: 16px;
  transition: 0.3s;
}

.dashboard-card:hover {
  transform: translateY(-5px);
}

.stat-card {
  background: linear-gradient(135deg, #ffffff 0%, #f7f9ff 100%);
  border: 1px solid #e8ecf7;
  box-shadow: 0 8px 24px rgba(31, 60, 136, 0.08);
}

.full-width-card {
  min-height: 140px;
  padding: 4px 0;
}

.stat-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-value {
  font-size: 2.4rem;
  font-weight: 700;
  color: #1f3c88;
  line-height: 1;
}

.chart-placeholder {
  height: 320px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f5f5;
  border-radius: 12px;
  color: #999;
  font-size: 18px;
}
</style>
