<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg reports-page">
    <!-- 1. PAGE HEADER -->
    <div class="row items-center justify-between q-mb-lg header-container">
      <div>
        <div class="row items-center q-gutter-sm">
          <q-icon name="assessment" size="32px" class="text-maroon" />
          <h1 class="text-h4 text-weight-bold q-my-none text-grey-9 page-title">
            Reports
          </h1>
          <q-badge
            color="maroon"
            text-color="white"
            label="MSU Main Campus"
            class="q-ml-sm text-caption"
          />
        </div>
        <div class="text-subtitle1 text-grey-7 q-mt-xs">
          Generate and view summarized student demographic and academic reports.
        </div>
        <div class="text-caption text-grey-6">
          Mindanao State University – Main Campus, Marawi City | Student Data
          Visualization System
        </div>
      </div>

      <div class="row items-center q-gutter-sm q-mt-sm-none q-mt-md">
        <q-chip outline color="grey-7" icon="event">
          Academic Year: 2025–2026
        </q-chip>
        <q-chip
          color="positive"
          text-color="white"
          icon="check_circle"
          class="text-weight-medium"
        >
          System Online
        </q-chip>
      </div>
    </div>

    <!-- 2. REPORT FILTERS CARD -->
    <q-card class="q-mb-lg shadow-1 report-card border-radius-12">
      <q-card-section class="q-pb-none">
        <div class="row items-center justify-between">
          <div
            class="row items-center q-gutter-xs text-h6 text-weight-bold text-grey-9"
          >
            <q-icon name="tune" class="text-maroon" size="22px" />
            <span>Report Filters</span>
          </div>
          <span class="text-caption text-grey-6"
            >Configure criteria to narrow down student records</span
          >
        </div>
      </q-card-section>

      <q-separator class="q-mt-sm" />

      <q-card-section>
        <div class="row q-col-gutter-md">
          <!-- Academic Year -->
          <div class="col-12 col-sm-6 col-md-3">
            <label
              class="text-caption text-weight-medium text-grey-8 q-mb-xs block"
              >Academic Year</label
            >
            <q-select
              v-model="filterAY"
              :options="ayOptions"
              outlined
              dense
              bg-color="white"
            >
              <template #prepend>
                <q-icon name="calendar_today" size="xs" color="grey-6" />
              </template>
            </q-select>
          </div>

          <!-- Semester -->
          <div class="col-12 col-sm-6 col-md-3">
            <label
              class="text-caption text-weight-medium text-grey-8 q-mb-xs block"
              >Semester</label
            >
            <q-select
              v-model="filterSemester"
              :options="semesterOptions"
              outlined
              dense
              bg-color="white"
            >
              <template #prepend>
                <q-icon name="date_range" size="xs" color="grey-6" />
              </template>
            </q-select>
          </div>

          <!-- College -->
          <div class="col-12 col-sm-6 col-md-3">
            <label
              class="text-caption text-weight-medium text-grey-8 q-mb-xs block"
              >College</label
            >
            <q-select
              v-model="filterCollege"
              :options="collegeOptions"
              outlined
              dense
              bg-color="white"
            >
              <template #prepend>
                <q-icon name="account_balance" size="xs" color="grey-6" />
              </template>
            </q-select>
          </div>

          <!-- Program -->
          <div class="col-12 col-sm-6 col-md-3">
            <label
              class="text-caption text-weight-medium text-grey-8 q-mb-xs block"
              >Program</label
            >
            <q-select
              v-model="filterProgram"
              :options="programOptions"
              outlined
              dense
              bg-color="white"
            >
              <template #prepend>
                <q-icon name="school" size="xs" color="grey-6" />
              </template>
            </q-select>
          </div>

          <!-- Gender -->
          <div class="col-12 col-sm-6 col-md-3">
            <label
              class="text-caption text-weight-medium text-grey-8 q-mb-xs block"
              >Gender</label
            >
            <q-select
              v-model="filterGender"
              :options="genderOptions"
              outlined
              dense
              bg-color="white"
            >
              <template #prepend>
                <q-icon name="wc" size="xs" color="grey-6" />
              </template>
            </q-select>
          </div>

          <!-- Year Level -->
          <div class="col-12 col-sm-6 col-md-3">
            <label
              class="text-caption text-weight-medium text-grey-8 q-mb-xs block"
              >Year Level</label
            >
            <q-select
              v-model="filterYearLevel"
              :options="yearLevelOptions"
              outlined
              dense
              bg-color="white"
            >
              <template #prepend>
                <q-icon name="stairs" size="xs" color="grey-6" />
              </template>
            </q-select>
          </div>

          <!-- Student Status -->
          <div class="col-12 col-sm-6 col-md-3">
            <label
              class="text-caption text-weight-medium text-grey-8 q-mb-xs block"
              >Student Status</label
            >
            <q-select
              v-model="filterStatus"
              :options="statusOptions"
              outlined
              dense
              bg-color="white"
            >
              <template #prepend>
                <q-icon name="verified_user" size="xs" color="grey-6" />
              </template>
            </q-select>
          </div>

          <!-- Province -->
          <div class="col-12 col-sm-6 col-md-3">
            <label
              class="text-caption text-weight-medium text-grey-8 q-mb-xs block"
              >Province</label
            >
            <q-select
              v-model="filterProvince"
              :options="provinceOptions"
              outlined
              dense
              bg-color="white"
            >
              <template #prepend>
                <q-icon name="place" size="xs" color="grey-6" />
              </template>
            </q-select>
          </div>
        </div>

        <!-- Filter Action Buttons -->
        <div class="row justify-end q-gutter-sm q-mt-md">
          <q-btn
            outline
            color="grey-8"
            icon="restart_alt"
            label="Reset Filters"
            no-caps
            class="filter-btn"
          />
          <q-btn
            unelevated
            class="bg-maroon text-white filter-btn"
            icon="filter_alt"
            label="Apply Filters"
            no-caps
          />
        </div>
      </q-card-section>
    </q-card>

    <!-- 3. REPORT SUMMARY CARDS -->
    <div class="row q-col-gutter-md q-mb-lg">
      <!-- Total Students -->
      <div class="col-12 col-sm-6 col-md-3">
        <q-card class="stat-card summary-card shadow-1 border-radius-12">
          <q-card-section class="row items-center justify-between no-wrap">
            <div>
              <div class="text-caption text-weight-medium text-grey-7"
                >Total Students</div
              >
              <div class="text-h4 text-weight-bolder text-maroon q-mt-xs"
                >1,250</div
              >
              <div class="row items-center q-mt-xs">
                <q-badge
                  color="positive"
                  text-color="white"
                  class="text-caption"
                >
                  <q-icon name="arrow_upward" size="10px" class="q-mr-xs" />
                  +5.1%
                </q-badge>
                <span class="text-caption text-grey-6 q-ml-xs"
                  >AY 2025–2026</span
                >
              </div>
            </div>
            <div class="stat-icon-wrapper bg-maroon-light">
              <q-icon name="groups" size="30px" class="text-maroon" />
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- Male Students -->
      <div class="col-12 col-sm-6 col-md-3">
        <q-card class="stat-card summary-card shadow-1 border-radius-12">
          <q-card-section class="row items-center justify-between no-wrap">
            <div>
              <div class="text-caption text-weight-medium text-grey-7"
                >Male Students</div
              >
              <div class="text-h4 text-weight-bolder text-blue-9 q-mt-xs"
                >620</div
              >
              <div class="row items-center q-mt-xs">
                <q-badge
                  color="blue-1"
                  text-color="blue-9"
                  class="text-caption text-weight-bold"
                >
                  49.6%
                </q-badge>
                <span class="text-caption text-grey-6 q-ml-xs"
                  >of student body</span
                >
              </div>
            </div>
            <div class="stat-icon-wrapper bg-blue-1">
              <q-icon name="man" size="30px" class="text-blue-9" />
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- Female Students -->
      <div class="col-12 col-sm-6 col-md-3">
        <q-card class="stat-card summary-card shadow-1 border-radius-12">
          <q-card-section class="row items-center justify-between no-wrap">
            <div>
              <div class="text-caption text-weight-medium text-grey-7"
                >Female Students</div
              >
              <div class="text-h4 text-weight-bolder text-pink-8 q-mt-xs"
                >630</div
              >
              <div class="row items-center q-mt-xs">
                <q-badge
                  color="pink-1"
                  text-color="pink-9"
                  class="text-caption text-weight-bold"
                >
                  50.4%
                </q-badge>
                <span class="text-caption text-grey-6 q-ml-xs"
                  >of student body</span
                >
              </div>
            </div>
            <div class="stat-icon-wrapper bg-pink-1">
              <q-icon name="woman" size="30px" class="text-pink-8" />
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- Average GWA -->
      <div class="col-12 col-sm-6 col-md-3">
        <q-card class="stat-card summary-card shadow-1 border-radius-12">
          <q-card-section class="row items-center justify-between no-wrap">
            <div>
              <div class="text-caption text-weight-medium text-grey-7"
                >Average GWA</div
              >
              <div class="text-h4 text-weight-bolder text-amber-9 q-mt-xs"
                >1.85</div
              >
              <div class="row items-center q-mt-xs">
                <q-badge
                  color="amber-2"
                  text-color="brown-9"
                  class="text-caption text-weight-bold"
                >
                  Dean's Honor Tier
                </q-badge>
              </div>
            </div>
            <div class="stat-icon-wrapper bg-amber-1">
              <q-icon name="grade" size="30px" class="text-amber-9" />
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- 4. GENERATED REPORT PREVIEW -->
    <q-card class="q-mb-lg shadow-1 report-card border-radius-12">
      <q-card-section>
        <div class="row items-center justify-between q-col-gutter-sm">
          <div>
            <div class="row items-center q-gutter-xs">
              <q-icon name="table_chart" class="text-maroon" size="24px" />
              <span class="text-h6 text-weight-bold text-grey-9"
                >Generated Report Preview</span
              >
            </div>
            <div class="text-caption text-grey-7 q-mt-xs">
              Official demographic breakdown and enrollment distribution
              summary.
            </div>
          </div>

          <!-- Preview Action Buttons -->
          <div class="row q-gutter-sm">
            <q-btn
              unelevated
              class="bg-maroon text-white"
              icon="assessment"
              label="Generate Report"
              no-caps
            />
            <q-btn
              outline
              color="negative"
              icon="picture_as_pdf"
              label="Download PDF"
              no-caps
            />
            <q-btn
              outline
              color="positive"
              icon="table_view"
              label="Export Excel"
              no-caps
            />
          </div>
        </div>

        <!-- Report Metadata Header Box -->
        <div
          class="report-meta-box q-pa-md q-mt-md rounded-borders bg-grey-1 border-subtle"
        >
          <div class="row q-col-gutter-y-sm">
            <div class="col-12 col-md-6">
              <div class="text-subtitle1 text-weight-bold text-maroon">
                Student Demographic and Academic Summary Report
              </div>
              <div class="text-caption text-grey-7"
                >Mindanao State University - Main Campus</div
              >
            </div>
            <div class="col-12 col-md-6">
              <div class="row q-col-gutter-x-md q-col-gutter-y-xs text-caption">
                <div class="col-6 col-sm-6">
                  <span class="text-weight-medium text-grey-8"
                    >Academic Year:</span
                  >
                  <span class="text-grey-9 q-ml-xs">2025–2026</span>
                </div>
                <div class="col-6 col-sm-6">
                  <span class="text-weight-medium text-grey-8">Semester:</span>
                  <span class="text-grey-9 q-ml-xs">1st Semester</span>
                </div>
                <div class="col-6 col-sm-6">
                  <span class="text-weight-medium text-grey-8">College:</span>
                  <span class="text-grey-9 q-ml-xs">All Colleges</span>
                </div>
                <div class="col-6 col-sm-6">
                  <span class="text-weight-medium text-grey-8">Program:</span>
                  <span class="text-grey-9 q-ml-xs">All Programs</span>
                </div>
                <div class="col-12">
                  <span class="text-weight-medium text-grey-8"
                    >Generated Date:</span
                  >
                  <span class="text-grey-9 q-ml-xs text-weight-bold"
                    >September 2026</span
                  >
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Preview Table -->
        <div class="q-mt-md">
          <q-table
            flat
            bordered
            :rows="reportPreviewRows"
            :columns="reportPreviewColumns"
            row-key="category"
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
                  class="text-weight-bold text-body2"
                >
                  {{ col.label }}
                </q-th>
              </q-tr>
            </template>

            <template #body="props">
              <q-tr
                :props="props"
                :class="{
                  'highlight-total': props.row.category === 'Total Students'
                }"
              >
                <q-td key="category" :props="props">
                  <div class="row items-center no-wrap">
                    <q-icon
                      :name="props.row.icon"
                      size="18px"
                      class="q-mr-sm"
                      :color="props.row.color"
                    />
                    <span class="text-weight-medium">{{
                      props.row.category
                    }}</span>
                    <q-badge
                      v-if="props.row.badge"
                      :color="props.row.badgeColor"
                      class="q-ml-sm text-caption"
                    >
                      {{ props.row.badge }}
                    </q-badge>
                  </div>
                </q-td>
                <q-td key="count" :props="props" class="text-weight-bold">
                  {{ props.row.count }}
                </q-td>
                <q-td key="percentage" :props="props">
                  <div class="row items-center no-wrap justify-end">
                    <span class="q-mr-sm text-weight-medium">{{
                      props.row.percentage
                    }}</span>
                    <div class="mini-bar-track">
                      <div
                        class="mini-bar-fill"
                        :style="{
                          width: props.row.barWidth,
                          backgroundColor: props.row.barColor
                        }"
                      ></div>
                    </div>
                  </div>
                </q-td>
              </q-tr>
            </template>
          </q-table>
        </div>
      </q-card-section>
    </q-card>

    <!-- 5. GRAPHICAL REPORTS -->
    <div class="q-mb-sm">
      <div class="row items-center justify-between q-mb-md">
        <div class="row items-center q-gutter-xs">
          <q-icon
            name="insert_chart_outlined"
            class="text-maroon"
            size="24px"
          />
          <h2
            class="text-h6 text-weight-bold q-my-none text-grey-9 section-title"
          >
            Graphical Reports
          </h2>
        </div>
        <span class="text-caption text-grey-6"
          >Visual summaries across demographic and academic dimensions</span
        >
      </div>

      <div class="row q-col-gutter-md">
        <!-- 1. Student Distribution by College -->
        <div class="col-12 col-md-6">
          <q-card class="shadow-1 report-card border-radius-12 full-height">
            <q-card-section>
              <div class="row items-center justify-between q-mb-md">
                <div class="text-subtitle1 text-weight-bold text-grey-9">
                  Student Distribution by College
                </div>
                <q-badge outline color="maroon">4 Colleges</q-badge>
              </div>

              <!-- Static Bar Visuals -->
              <div class="chart-box">
                <div
                  v-for="item in collegeDistData"
                  :key="item.college"
                  class="q-mb-sm"
                >
                  <div class="row justify-between text-caption q-mb-xs">
                    <span class="text-weight-medium text-grey-8"
                      >{{ item.college }} - {{ item.fullName }}</span
                    >
                    <span class="text-weight-bold text-grey-9"
                      >{{ item.count }} students ({{ item.percent }}%)</span
                    >
                  </div>
                  <div class="chart-progress-track">
                    <div
                      class="chart-progress-bar"
                      :style="{
                        width: item.percent + '%',
                        backgroundColor: item.color
                      }"
                    ></div>
                  </div>
                </div>
                <div
                  class="row justify-between text-caption text-grey-6 q-mt-md border-top-subtle q-pt-xs"
                >
                  <span>Scale: 0</span>
                  <span>100</span>
                  <span>200</span>
                  <span>300</span>
                  <span>450 Max</span>
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <!-- 2. Student Distribution by Gender -->
        <div class="col-12 col-md-6">
          <q-card class="shadow-1 report-card border-radius-12 full-height">
            <q-card-section>
              <div class="row items-center justify-between q-mb-md">
                <div class="text-subtitle1 text-weight-bold text-grey-9">
                  Student Distribution by Gender
                </div>
                <q-badge outline color="primary">Total: 1,250</q-badge>
              </div>

              <!-- Static Gender Visuals -->
              <div class="chart-box">
                <!-- Visual Gender Split Bar -->
                <div class="gender-split-bar q-mb-md">
                  <div class="gender-split-male" style="width: 49.6%">
                    <span>Male 49.6%</span>
                  </div>
                  <div class="gender-split-female" style="width: 50.4%">
                    <span>Female 50.4%</span>
                  </div>
                </div>

                <div class="row q-col-gutter-md q-mt-sm">
                  <div class="col-6">
                    <div
                      class="gender-stat-card bg-blue-1 border-radius-8 q-pa-sm text-center"
                    >
                      <q-icon name="male" size="32px" color="blue-9" />
                      <div class="text-caption text-grey-8">Male Students</div>
                      <div class="text-h5 text-weight-bold text-blue-9"
                        >620</div
                      >
                      <div class="text-caption text-grey-7"
                        >49.6% of population</div
                      >
                    </div>
                  </div>
                  <div class="col-6">
                    <div
                      class="gender-stat-card bg-pink-1 border-radius-8 q-pa-sm text-center"
                    >
                      <q-icon name="female" size="32px" color="pink-8" />
                      <div class="text-caption text-grey-8"
                        >Female Students</div
                      >
                      <div class="text-h5 text-weight-bold text-pink-8"
                        >630</div
                      >
                      <div class="text-caption text-grey-7"
                        >50.4% of population</div
                      >
                    </div>
                  </div>
                </div>

                <div class="text-center text-caption text-grey-6 q-mt-sm">
                  Near 1:1 balanced gender parity ratio across all colleges.
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <!-- 3. Student Distribution by Year Level -->
        <div class="col-12 col-md-6">
          <q-card class="shadow-1 report-card border-radius-12 full-height">
            <q-card-section>
              <div class="row items-center justify-between q-mb-md">
                <div class="text-subtitle1 text-weight-bold text-grey-9">
                  Student Distribution by Year Level
                </div>
                <q-badge outline color="purple">Undergraduate</q-badge>
              </div>

              <!-- Static Vertical/Horizontal Bar Visuals -->
              <div class="chart-box">
                <div
                  v-for="item in yearLevelDistData"
                  :key="item.level"
                  class="q-mb-sm"
                >
                  <div class="row justify-between text-caption q-mb-xs">
                    <span class="text-weight-medium text-grey-8">{{
                      item.level
                    }}</span>
                    <span class="text-weight-bold text-grey-9"
                      >{{ item.count }} ({{ item.percent }}%)</span
                    >
                  </div>
                  <div class="chart-progress-track">
                    <div
                      class="chart-progress-bar"
                      :style="{
                        width: (item.count / 420) * 100 + '%',
                        backgroundColor: item.color
                      }"
                    ></div>
                  </div>
                </div>

                <div
                  class="row justify-around q-mt-md bg-grey-1 q-pa-sm rounded-borders text-center text-caption"
                >
                  <div>
                    <div class="text-weight-bold text-indigo-9">1st Year</div>
                    <div>380 (30.4%)</div>
                  </div>
                  <q-separator vertical />
                  <div>
                    <div class="text-weight-bold text-teal-9">2nd Year</div>
                    <div>320 (25.6%)</div>
                  </div>
                  <q-separator vertical />
                  <div>
                    <div class="text-weight-bold text-amber-9">3rd Year</div>
                    <div>300 (24.0%)</div>
                  </div>
                  <q-separator vertical />
                  <div>
                    <div class="text-weight-bold text-deep-purple-9"
                      >4th Year</div
                    >
                    <div>250 (20.0%)</div>
                  </div>
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <!-- 4. Student Status Distribution -->
        <div class="col-12 col-md-6">
          <q-card class="shadow-1 report-card border-radius-12 full-height">
            <q-card-section>
              <div class="row items-center justify-between q-mb-md">
                <div class="text-subtitle1 text-weight-bold text-grey-9">
                  Student Status Distribution
                </div>
                <q-badge outline color="positive">88% Enrolled</q-badge>
              </div>

              <!-- Static Status Visuals -->
              <div class="chart-box">
                <div
                  v-for="item in statusDistData"
                  :key="item.status"
                  class="q-mb-xs"
                >
                  <div class="row justify-between text-caption q-mb-xs">
                    <div class="row items-center">
                      <span
                        class="status-indicator-dot"
                        :style="{ backgroundColor: item.color }"
                      ></span>
                      <span class="text-weight-medium text-grey-8">{{
                        item.status
                      }}</span>
                    </div>
                    <span class="text-weight-bold text-grey-9"
                      >{{ item.count }} ({{ item.percent }}%)</span
                    >
                  </div>
                  <div class="chart-progress-track">
                    <div
                      class="chart-progress-bar"
                      :style="{
                        width: item.percent + '%',
                        backgroundColor: item.color
                      }"
                    ></div>
                  </div>
                </div>

                <div class="text-caption text-grey-6 q-mt-sm">
                  Active regular enrollment stands at 88.0% with
                  attrition/dropout rate contained at 2.0%.
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>
    </div>

    <!-- 6 & 7. ACADEMIC PERFORMANCE SUMMARY & STUDENT LOCATION SUMMARY -->
    <div class="row q-col-gutter-md q-my-md">
      <!-- 6. ACADEMIC PERFORMANCE SUMMARY -->
      <div class="col-12 col-lg-6">
        <q-card class="shadow-1 report-card border-radius-12 full-height">
          <q-card-section>
            <div class="row items-center justify-between q-mb-sm">
              <div class="row items-center q-gutter-xs">
                <q-icon
                  name="workspace_premium"
                  class="text-maroon"
                  size="22px"
                />
                <span class="text-subtitle1 text-weight-bold text-grey-9"
                  >Academic Performance Summary</span
                >
              </div>
              <q-badge color="amber-9" text-color="white"
                >Campus Avg: 1.85 GWA</q-badge
              >
            </div>
            <div class="text-caption text-grey-6 q-mb-md">
              College-level performance metrics based on overall student General
              Weighted Average.
            </div>

            <!-- Table -->
            <q-table
              flat
              bordered
              :rows="academicPerfRows"
              :columns="academicPerfColumns"
              row-key="college"
              hide-bottom
              :pagination="{ rowsPerPage: 0 }"
              class="custom-table q-mb-md"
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
                  <q-td key="college" :props="props">
                    <div class="text-weight-bold text-maroon">{{
                      props.row.college
                    }}</div>
                    <div class="text-caption text-grey-6">{{
                      props.row.collegeName
                    }}</div>
                  </q-td>
                  <q-td key="averageGwa" :props="props">
                    <q-badge
                      :color="props.row.badgeColor"
                      class="text-weight-bold text-body2"
                    >
                      {{ props.row.averageGwa }}
                    </q-badge>
                  </q-td>
                  <q-td
                    key="students"
                    :props="props"
                    class="text-weight-medium"
                  >
                    {{ props.row.students }}
                  </q-td>
                </q-tr>
              </template>
            </q-table>

            <!-- Simple static GWA distribution visualization -->
            <div
              class="gwa-viz-container q-pa-sm bg-grey-1 rounded-borders border-subtle"
            >
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">
                GWA Distribution Scale & Performance Bands
              </div>
              <div
                class="gwa-scale-bar row no-wrap rounded-borders overflow-hidden"
              >
                <div
                  class="gwa-band bg-green-7 text-white text-center text-caption"
                  style="width: 35%"
                >
                  1.00 – 1.75 (Excellent: 33.6%)
                </div>
                <div
                  class="gwa-band bg-teal-6 text-white text-center text-caption"
                  style="width: 32%"
                >
                  1.76 – 2.00 (Very Good: 31.2%)
                </div>
                <div
                  class="gwa-band bg-amber-7 text-white text-center text-caption"
                  style="width: 23%"
                >
                  2.01 – 2.50 (Good: 25.2%)
                </div>
                <div
                  class="gwa-band bg-orange-7 text-white text-center text-caption"
                  style="width: 10%"
                >
                  2.51 – 3.00 (Passing: 10.0%)
                </div>
              </div>
              <div class="row justify-between text-caption text-grey-6 q-mt-xs">
                <span>1.00 (Highest Rating)</span>
                <span>Campus Median: 1.85</span>
                <span>3.00 (Passing Mark)</span>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- 7. STUDENT LOCATION SUMMARY -->
      <div class="col-12 col-lg-6">
        <q-card class="shadow-1 report-card border-radius-12 full-height">
          <q-card-section>
            <div class="row items-center justify-between q-mb-sm">
              <div class="row items-center q-gutter-xs">
                <q-icon name="pin_drop" class="text-maroon" size="22px" />
                <span class="text-subtitle1 text-weight-bold text-grey-9"
                  >Student Location Summary</span
                >
              </div>
              <q-badge color="blue-9" text-color="white"
                >Geographic Reach</q-badge
              >
            </div>
            <div class="text-caption text-grey-6 q-mb-md">
              Demographic distribution of students by province of origin.
            </div>

            <!-- Table -->
            <q-table
              flat
              bordered
              :rows="locationRows"
              :columns="locationColumns"
              row-key="province"
              hide-bottom
              :pagination="{ rowsPerPage: 0 }"
              class="custom-table q-mb-md"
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
                  <q-td key="province" :props="props">
                    <div class="row items-center no-wrap">
                      <q-icon
                        name="location_on"
                        size="16px"
                        color="maroon"
                        class="q-mr-xs"
                      />
                      <span class="text-weight-medium text-grey-9">{{
                        props.row.province
                      }}</span>
                    </div>
                  </q-td>
                  <q-td key="students" :props="props" class="text-weight-bold">
                    {{ props.row.students }}
                  </q-td>
                  <q-td key="percentage" :props="props">
                    <div class="row items-center no-wrap justify-end">
                      <span class="q-mr-sm text-weight-medium">{{
                        props.row.percentage
                      }}</span>
                      <div class="mini-bar-track">
                        <div
                          class="mini-bar-fill"
                          :style="{
                            width: props.row.percentage,
                            backgroundColor: '#800000'
                          }"
                        ></div>
                      </div>
                    </div>
                  </q-td>
                </q-tr>
              </template>
            </q-table>

            <!-- Geographic highlight note -->
            <div
              class="row items-center q-pa-sm bg-blue-1 text-blue-9 rounded-borders border-subtle"
            >
              <q-icon name="info" size="18px" class="q-mr-sm" />
              <div class="text-caption">
                Majority <strong>(56.0%)</strong> originates from Lanao del Sur,
                followed by regional representation across Mindanao provinces.
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- 8. STUDENT ENROLLMENT TRENDS -->
    <q-card class="q-mb-lg shadow-1 report-card border-radius-12">
      <q-card-section>
        <div class="row items-center justify-between q-mb-md">
          <div>
            <div class="row items-center q-gutter-xs">
              <q-icon name="trending_up" class="text-maroon" size="24px" />
              <h2
                class="text-h6 text-weight-bold q-my-none text-grey-9 section-title"
              >
                Student Enrollment Trends
              </h2>
            </div>
            <div class="text-caption text-grey-6 q-mt-xs">
              Five-Year Longitudinal Enrollment Growth Analysis (2021 to 2026)
            </div>
          </div>
          <q-badge color="positive" class="text-caption text-weight-bold">
            +27.5% 5-Year Growth
          </q-badge>
        </div>

        <!-- Static Trend Visualization (SVG + Data Grid) -->
        <div
          class="trend-chart-container q-pa-md bg-grey-1 rounded-borders border-subtle"
        >
          <!-- Trend Graph Visual -->
          <div class="trend-bars-row row items-end justify-around q-py-lg">
            <div
              v-for="point in enrollmentTrends"
              :key="point.year"
              class="trend-col column items-center"
            >
              <div class="text-weight-bolder text-maroon text-caption q-mb-xs">
                {{ point.count }}
              </div>
              <div
                class="trend-bar-pillar"
                :style="{ height: point.barHeight + 'px' }"
              >
                <div class="trend-bar-cap"></div>
              </div>
              <div class="text-caption text-weight-medium text-grey-8 q-mt-sm">
                {{ point.year }}
              </div>
              <div class="text-caption text-grey-6" style="font-size: 11px">
                {{ point.growth }}
              </div>
            </div>
          </div>

          <!-- Trend Data Table / Summary Row -->
          <div class="row q-col-gutter-sm border-top-subtle q-pt-md q-mt-sm">
            <div
              v-for="point in enrollmentTrends"
              :key="'card-' + point.year"
              class="col-12 col-sm"
            >
              <div
                class="bg-white q-pa-sm rounded-borders text-center shadow-1"
              >
                <div class="text-caption text-grey-6">{{ point.year }}</div>
                <div class="text-subtitle1 text-weight-bold text-grey-9">{{
                  point.count
                }}</div>
                <div class="text-caption text-positive text-weight-medium">{{
                  point.growth
                }}</div>
              </div>
            </div>
          </div>
        </div>
      </q-card-section>
    </q-card>

    <!-- 9. REPORT INFORMATION -->
    <q-card class="shadow-1 report-info-card border-radius-12">
      <q-card-section>
        <div class="row items-center justify-between q-col-gutter-sm">
          <div class="row items-center q-gutter-sm">
            <q-icon name="info" color="maroon" size="20px" />
            <span class="text-subtitle2 text-weight-bold text-grey-9"
              >Report Information & Governance</span
            >
          </div>
          <q-badge color="grey-8" text-color="white" label="System Generated" />
        </div>

        <q-separator class="q-my-sm" />

        <div class="row q-col-gutter-md text-caption">
          <div class="col-12 col-sm-6 col-md-3">
            <div class="text-grey-6 text-weight-medium">Data Source</div>
            <div class="text-grey-9 text-weight-bold q-mt-xs row items-center">
              <q-icon name="storage" size="16px" class="q-mr-xs text-grey-7" />
              Student Records Database
            </div>
          </div>

          <div class="col-12 col-sm-6 col-md-3">
            <div class="text-grey-6 text-weight-medium">Report Type</div>
            <div class="text-grey-9 text-weight-bold q-mt-xs row items-center">
              <q-icon
                name="description"
                size="16px"
                class="q-mr-xs text-grey-7"
              />
              Demographic and Academic Summary
            </div>
          </div>

          <div class="col-12 col-sm-6 col-md-3">
            <div class="text-grey-6 text-weight-medium">Access Level</div>
            <div class="text-grey-9 text-weight-bold q-mt-xs row items-center">
              <q-icon
                name="security"
                size="16px"
                class="q-mr-xs text-negative"
              />
              Authorized Users Only
            </div>
          </div>

          <div class="col-12 col-sm-6 col-md-3">
            <div class="text-grey-6 text-weight-medium">Status</div>
            <div class="text-grey-9 text-weight-bold q-mt-xs row items-center">
              <q-icon
                name="construction"
                size="16px"
                class="q-mr-xs text-warning"
              />
              Static Preview / For Development
            </div>
          </div>
        </div>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'

// 2. Filter Models and Static Options
const filterAY = ref('2025–2026')
const ayOptions = [
  '2025–2026',
  '2024–2025',
  '2023–2024',
  '2022–2023',
  '2021–2022'
]

const filterSemester = ref('1st Semester')
const semesterOptions = ['1st Semester', '2nd Semester', 'Summer Term']

const filterCollege = ref('All Colleges')
const collegeOptions = [
  'All Colleges',
  'College of Information and Computing Sciences (CICS)',
  'College of Arts and Sciences (CAS)',
  'College of Engineering (COE)',
  'College of Education (CED)'
]

const filterProgram = ref('All Programs')
const programOptions = [
  'All Programs',
  'BS in Computer Science',
  'BS in Information Technology',
  'BS in Civil Engineering',
  'BS in Education'
]

const filterGender = ref('All Genders')
const genderOptions = ['All Genders', 'Male', 'Female']

const filterYearLevel = ref('All Year Levels')
const yearLevelOptions = [
  'All Year Levels',
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year'
]

const filterStatus = ref('All Statuses')
const statusOptions = [
  'All Statuses',
  'Enrolled',
  'Graduated',
  'Failed',
  'Dropped',
  'Shifted'
]

const filterProvince = ref('All Provinces')
const provinceOptions = [
  'All Provinces',
  'Lanao del Sur',
  'Maguindanao',
  'Bukidnon',
  'Misamis Oriental',
  'Lanao del Norte',
  'Other Provinces'
]

// 4. Generated Report Preview Table Configuration
const reportPreviewColumns = [
  { name: 'category', label: 'Category', field: 'category', align: 'left' },
  { name: 'count', label: 'Count', field: 'count', align: 'center' },
  {
    name: 'percentage',
    label: 'Percentage',
    field: 'percentage',
    align: 'right'
  }
]

const reportPreviewRows = [
  {
    category: 'Total Students',
    count: '1,250',
    percentage: '100%',
    barWidth: '100%',
    barColor: '#800000',
    icon: 'groups',
    color: 'maroon',
    badge: 'Baseline',
    badgeColor: 'maroon'
  },
  {
    category: 'Male',
    count: '620',
    percentage: '49.6%',
    barWidth: '49.6%',
    barColor: '#1976d2',
    icon: 'man',
    color: 'blue-8',
    badge: 'Gender',
    badgeColor: 'blue-7'
  },
  {
    category: 'Female',
    count: '630',
    percentage: '50.4%',
    barWidth: '50.4%',
    barColor: '#d81b60',
    icon: 'woman',
    color: 'pink-8',
    badge: 'Gender',
    badgeColor: 'pink-7'
  },
  {
    category: 'Enrolled',
    count: '1,100',
    percentage: '88.0%',
    barWidth: '88.0%',
    barColor: '#2e7d32',
    icon: 'how_to_reg',
    color: 'positive',
    badge: 'Active',
    badgeColor: 'positive'
  },
  {
    category: 'Graduated',
    count: '80',
    percentage: '6.4%',
    barWidth: '6.4%',
    barColor: '#0288d1',
    icon: 'school',
    color: 'info',
    badge: 'Alumni',
    badgeColor: 'info'
  },
  {
    category: 'Failed',
    count: '30',
    percentage: '2.4%',
    barWidth: '2.4%',
    barColor: '#c62828',
    icon: 'error_outline',
    color: 'negative',
    badge: 'Academic Action',
    badgeColor: 'negative'
  },
  {
    category: 'Dropped',
    count: '25',
    percentage: '2.0%',
    barWidth: '2.0%',
    barColor: '#e65100',
    icon: 'person_off',
    color: 'warning',
    badge: 'Inactive',
    badgeColor: 'warning'
  },
  {
    category: 'Shifted',
    count: '15',
    percentage: '1.2%',
    barWidth: '1.2%',
    barColor: '#6a1b9a',
    icon: 'swap_horiz',
    color: 'purple',
    badge: 'Transfer',
    badgeColor: 'purple'
  }
]

// 5. Graphical Reports Static Data
const collegeDistData = [
  {
    college: 'CICS',
    fullName: 'Information & Computing Sciences',
    count: 420,
    percent: 33.6,
    color: '#800000'
  },
  {
    college: 'CAS',
    fullName: 'Arts and Sciences',
    count: 300,
    percent: 24.0,
    color: '#1976d2'
  },
  {
    college: 'COE',
    fullName: 'Engineering',
    count: 280,
    percent: 22.4,
    color: '#00897b'
  },
  {
    college: 'CED',
    fullName: 'Education',
    count: 250,
    percent: 20.0,
    color: '#f57c00'
  }
]

const yearLevelDistData = [
  { level: '1st Year (Freshmen)', count: 380, percent: 30.4, color: '#3949ab' },
  {
    level: '2nd Year (Sophomores)',
    count: 320,
    percent: 25.6,
    color: '#00897b'
  },
  { level: '3rd Year (Juniors)', count: 300, percent: 24.0, color: '#ffa000' },
  { level: '4th Year (Seniors)', count: 250, percent: 20.0, color: '#6a1b9a' }
]

const statusDistData = [
  { status: 'Enrolled', count: 1100, percent: 88.0, color: '#2e7d32' },
  { status: 'Graduated', count: 80, percent: 6.4, color: '#0288d1' },
  { status: 'Failed', count: 30, percent: 2.4, color: '#c62828' },
  { status: 'Dropped', count: 25, percent: 2.0, color: '#ef6c00' },
  { status: 'Shifted', count: 15, percent: 1.2, color: '#8e24aa' }
]

// 6. Academic Performance Summary Data
const academicPerfColumns = [
  { name: 'college', label: 'College', field: 'college', align: 'left' },
  {
    name: 'averageGwa',
    label: 'Average GWA',
    field: 'averageGwa',
    align: 'center'
  },
  { name: 'students', label: 'Students', field: 'students', align: 'right' }
]

const academicPerfRows = [
  {
    college: 'CICS',
    collegeName: 'College of Information and Computing Sciences',
    averageGwa: '1.75',
    students: '420',
    badgeColor: 'green-8'
  },
  {
    college: 'CAS',
    collegeName: 'College of Arts and Sciences',
    averageGwa: '1.90',
    students: '300',
    badgeColor: 'teal-8'
  },
  {
    college: 'COE',
    collegeName: 'College of Engineering',
    averageGwa: '1.82',
    students: '280',
    badgeColor: 'green-7'
  },
  {
    college: 'CED',
    collegeName: 'College of Education',
    averageGwa: '1.95',
    students: '250',
    badgeColor: 'amber-9'
  }
]

// 7. Student Location Summary Data
const locationColumns = [
  { name: 'province', label: 'Province', field: 'province', align: 'left' },
  {
    name: 'students',
    label: 'Number of Students',
    field: 'students',
    align: 'center'
  },
  {
    name: 'percentage',
    label: 'Percentage',
    field: 'percentage',
    align: 'right'
  }
]

const locationRows = [
  { province: 'Lanao del Sur', students: '700', percentage: '56.0%' },
  { province: 'Maguindanao', students: '250', percentage: '20.0%' },
  { province: 'Bukidnon', students: '150', percentage: '12.0%' },
  { province: 'Other Provinces', students: '150', percentage: '12.0%' }
]

// 8. Student Enrollment Trends Data
const enrollmentTrends = [
  { year: '2021–2022', count: '980', growth: 'Baseline', barHeight: 98 },
  { year: '2022–2023', count: '1,050', growth: '+7.1%', barHeight: 115 },
  { year: '2023–2024', count: '1,120', growth: '+6.7%', barHeight: 132 },
  { year: '2024–2025', count: '1,190', growth: '+6.3%', barHeight: 150 },
  { year: '2025–2026', count: '1,250', growth: '+5.0%', barHeight: 170 }
]
</script>

<style scoped>
/* Theme colors */
.text-maroon {
  color: #800000 !important;
}

.bg-maroon {
  background-color: #800000 !important;
}

.bg-maroon-light {
  background-color: #fce8e8;
}

.border-radius-12 {
  border-radius: 12px;
}

.border-radius-8 {
  border-radius: 8px;
}

.border-subtle {
  border: 1px solid #e0e0e0;
}

.border-top-subtle {
  border-top: 1px solid #e5e7eb;
}

.report-card {
  background: #ffffff;
  border: 1px solid #eaedf3;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.report-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

.stat-card {
  background: #ffffff;
  border-left: 4px solid #800000;
  transition: transform 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-3px);
}

.stat-icon-wrapper {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.filter-btn {
  min-width: 130px;
}

/* Custom Table Styles */
.custom-table {
  border-radius: 8px;
  overflow: hidden;
}

.highlight-total {
  background-color: #faf0f0;
  font-weight: 700;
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

/* Chart visual elements */
.chart-box {
  padding: 8px 4px;
}

.chart-progress-track {
  width: 100%;
  height: 10px;
  background-color: #eef2f6;
  border-radius: 6px;
  overflow: hidden;
}

.chart-progress-bar {
  height: 100%;
  border-radius: 6px;
}

/* Gender Split Bar */
.gender-split-bar {
  height: 32px;
  display: flex;
  border-radius: 8px;
  overflow: hidden;
  font-size: 12px;
  font-weight: bold;
  color: #ffffff;
}

.gender-split-male {
  background-color: #1976d2;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
}

.gender-split-female {
  background-color: #d81b60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
}

.status-indicator-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
  margin-right: 8px;
}

/* GWA Visual Scale */
.gwa-scale-bar {
  height: 28px;
}

.gwa-band {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
  padding: 0 4px;
}

/* Trend Bar Pillar Visualization */
.trend-chart-container {
  min-height: 220px;
}

.trend-bars-row {
  min-height: 190px;
}

.trend-col {
  flex: 1;
  max-width: 110px;
}

.trend-bar-pillar {
  width: 38px;
  background: linear-gradient(180deg, #800000 0%, #b22222 100%);
  border-radius: 6px 6px 0 0;
  position: relative;
  box-shadow: 0 4px 10px rgba(128, 0, 0, 0.25);
  transition: height 0.3s ease;
}

.trend-bar-cap {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: #ffcdd2;
  border-radius: 6px 6px 0 0;
}

.report-info-card {
  background: #fdfdfd;
  border: 1px solid #e2e8f0;
}
</style>
