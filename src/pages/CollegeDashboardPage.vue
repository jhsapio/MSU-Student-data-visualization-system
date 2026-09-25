<template>
  <q-page class="bg-grey-2 q-pa-md">
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="Colleges" />
    </q-breadcrumbs>

    <div class="text-h5 text-weight-bold">College Dashboard</div>
    <div class="text-subtitle2 text-grey-7">
      Student population breakdown by college
    </div>

    <div class="row q-col-gutter-md q-mt-lg">
      <div class="col-12 col-md-6">
        <q-card class="dashboard-card year-card">
          <q-card-section class="year-card__section">
            <div class="card-menu">
              <q-btn flat round dense icon="more_vert" size="sm">
                <q-menu anchor="bottom right" self="top right">
                  <q-list>
                    <q-item
                      clickable
                      v-close-popup
                      @click="downloadSummaryReport('Year Level')"
                    >
                      <q-item-section>Download Summary Report</q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </q-btn>
            </div>

            <div class="card-title">College Departments</div>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup></script>

<style scoped>

.card-title {
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 8px;
}

.year-card__section {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.card-menu {
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 1;
}
</style>
