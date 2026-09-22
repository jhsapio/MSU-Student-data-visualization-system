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

    <!-- Charts row 1: Colleges + Map -->
    <div class="row q-col-gutter-md q-mt-lg">
      <div class="col-12 col-lg-8">
        <q-card class="dashboard-card">
          <q-card-section>
            <div class="text-h6 text-center">Colleges</div>

            <div class="colleges-chart">
              <div class="colleges-chart__bars">
                <div
                  v-for="college in colleges"
                  :key="college.label"
                  class="college-bar-wrap"
                >
                  <div
                    class="college-bar"
                    :style="{
                      height: (college.value / collegesMax) * 100 + '%',
                      background: college.color
                    }"
                  ></div>
                </div>
              </div>
              <div class="colleges-chart__labels">
                <span v-for="college in colleges" :key="college.label">
                  {{ college.label }}
                </span>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-lg-4">
        <q-card class="dashboard-card map-card">
          <q-card-section>
            <img
              src="@/assets/ph-map.png"
              alt="Philippines map by region"
              class="ph-map"
            />
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Charts row 2: Year Level + blank -->
    <div class="row q-col-gutter-md q-mt-lg">
      <div class="col-12 col-lg-6">
        <q-card class="dashboard-card">
          <q-card-section>
            <div
              v-for="year in yearLevels"
              :key="year.label"
              class="year-bar-row"
            >
              <span class="year-bar-label">{{ year.label }}</span>
              <div class="year-bar-track">
                <div
                  class="year-bar-fill"
                  :style="{ width: year.percent + '%' }"
                ></div>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-lg-6">
        <q-card class="dashboard-card blank-card">
          <q-card-section></q-card-section>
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

/* Colleges bar chart */
.colleges-chart {
  margin-top: 12px;
  background: #f7f7f8;
  border-radius: 12px;
  padding: 16px 12px 8px;
}

.colleges-chart__bars {
  display: flex;
  align-items: flex-end;
  height: 260px;
  gap: 10px;
}

.college-bar-wrap {
  flex: 1;
  height: 100%;
  display: flex;
  align-items: flex-end;
}

.college-bar {
  width: 100%;
  border-radius: 4px 4px 0 0;
  transition: height 0.3s;
}

.colleges-chart__labels {
  display: flex;
  gap: 10px;
  margin-top: 6px;
}

.colleges-chart__labels span {
  flex: 1;
  text-align: center;
  font-size: 11px;
  color: #6b7280;
  font-weight: 600;
}

/* Philippines map (illustrative placeholder) */
.map-card {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ph-map {
  width: 100%;
  max-width: 220px;
  height: auto;
}

.ph-region--luzon {
  fill: #2563eb;
}

.ph-region--visayas {
  fill: #f5b301;
}

.ph-region--mindanao {
  fill: #dc2626;
}

/* Year level horizontal bars */
.year-bar-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.year-bar-row:last-child {
  margin-bottom: 0;
}

.year-bar-label {
  width: 70px;
  flex-shrink: 0;
  font-size: 13px;
  color: #6b7280;
  font-weight: 600;
  text-align: right;
}

.year-bar-track {
  flex: 1;
  background: #f0f0f2;
  border-radius: 6px;
  overflow: hidden;
  height: 22px;
}

.year-bar-fill {
  height: 100%;
  background: #312e81;
  border-radius: 6px;
  transition: width 0.3s;
}

/* Blank card */
.blank-card {
  min-height: 260px;
}
</style>
