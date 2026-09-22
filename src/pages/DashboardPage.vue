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

    <div class="row q-col-gutter-md">
      <!-- Total Students -->
      <div class="col-12 col-sm-6 col-md-4">
        <q-card class="dashboard-card stat-card full-width-card">
          <q-card-section>
            <div class="text-caption text-grey-7">Total Students</div>
            <div class="stat-value stat-value--total">
              {{ formattedTotal }}
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- Gender -->
      <div class="col-12 col-sm-6 col-md-4">
        <q-card class="dashboard-card stat-card full-width-card">
          <q-card-section>
            <div class="text-caption text-grey-7">Gender</div>
            <div class="row items-center justify-center gender-row">
              <span class="stat-value stat-value--male">
                {{ formattedMale }}
              </span>
              <q-separator vertical class="gender-divider" />
              <span class="stat-value stat-value--female">
                {{ formattedFemale }}
              </span>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- Population Progress -->
      <div class="col-12 col-sm-6 col-md-4">
        <q-card class="dashboard-card stat-card full-width-card">
          <q-card-section>
            <div class="text-caption text-grey-7">Population Progress</div>
            <div class="progress-value">
              <q-icon name="arrow_upward" size="18px" />
              {{ progressPercent }}% ({{ progressCount }})
            </div>
            <div class="progress-sub">from previous semester</div>
          </q-card-section>
        </q-card>
      </div>
    </div>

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
  text-align: center;
}

.stat-value--total {
  color: #16a34a;
}

.gender-row {
  gap: 16px;
}

.stat-value--male {
  font-size: 1.8rem;
  color: #2563eb;
}

.stat-value--female {
  font-size: 1.8rem;
  color: #ec4899;
}

.gender-divider {
  height: 28px;
}

.progress-value {
  font-size: 1.15rem;
  font-weight: 700;
  color: #16a34a;
  display: flex;
  align-items: center;
  gap: 2px;
}

.progress-sub {
  font-size: 0.8rem;
  font-weight: 500;
  color: #16a34a;
  margin-top: 2px;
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
