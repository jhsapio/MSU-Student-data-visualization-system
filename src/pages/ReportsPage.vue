<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg reports-page">
    <!-- HEADER -->
    <div class="row items-center q-gutter-sm q-mb-xs no-print">
      <q-icon name="assessment" size="32px" class="text-maroon" />
      <h1 class="text-h4 text-weight-bold q-my-none text-grey-9">Reports</h1>
    </div>
    <div class="text-subtitle1 text-grey-7 q-mb-lg no-print">
      Choose the students and what to include, then generate a report you can
      download as Excel or PDF.
    </div>

    <!-- 1. REPORT FILTERS -->
    <q-card class="shadow-1 report-card border-radius-12 q-mb-md no-print">
      <q-card-section>
        <div class="section-title">
          <q-icon name="tune" class="text-maroon" size="22px" />
          <span>Report Filters</span>
          <span class="text-caption text-grey-6 q-ml-sm"
            >Which students to include</span
          >
        </div>
        <StudentFilterForm
          v-model="filters"
          :summary-only="summaryOnly"
          hide-stopped
        />
        <ActiveFilterChips v-model="filters" class="q-mt-md" />
      </q-card-section>
    </q-card>

    <!-- 2. REPORT CONTENTS -->
    <q-card class="shadow-1 report-card border-radius-12 q-mb-md no-print">
      <q-card-section>
        <div class="row items-center justify-between q-mb-sm">
          <div class="section-title q-mb-none">
            <q-icon name="checklist" class="text-maroon" size="22px" />
            <span>Include in Report</span>
            <span class="text-caption text-grey-6 q-ml-sm"
              >Only the checked parts appear in the report</span
            >
          </div>
          <div class="q-gutter-xs">
            <q-btn
              flat
              dense
              no-caps
              color="maroon"
              label="Select all"
              @click="selectAll"
            />
            <q-btn
              flat
              dense
              no-caps
              color="grey-8"
              label="Clear"
              @click="included = []"
            />
          </div>
        </div>

        <div class="contents-grid">
          <div v-for="part in partOptions" :key="part.key">
            <q-checkbox
              v-model="included"
              :val="part.key"
              :label="part.label"
              :disable="part.disabled"
              color="maroon"
              dense
            />
            <div class="contents-note">{{ part.note }}</div>
          </div>
        </div>

        <div class="row justify-end q-mt-md">
          <q-btn
            unelevated
            no-caps
            color="maroon"
            icon="assessment"
            label="Generate Report"
            :loading="generating"
            @click="generateAndShow"
          />
        </div>
      </q-card-section>
    </q-card>

    <!-- 3. REPORT (hidden until Generate Report is clicked) -->
    <q-card
      v-if="report || generating"
      ref="previewCard"
      class="shadow-1 report-card border-radius-12 report-preview-card"
      :class="{ 'report-preview-card--new': highlight }"
    >
      <q-card-section>
        <div class="row items-center justify-between q-mb-md no-print">
          <div class="section-title q-mb-none">
            <q-icon name="description" class="text-maroon" size="22px" />
            <span>Report Preview</span>
          </div>
          <div class="row q-gutter-sm">
            <q-btn
              outline
              no-caps
              color="maroon"
              icon="table_view"
              label="Download Excel"
              :disable="!report || stale || !!downloading"
              :loading="downloading === 'xlsx'"
              @click="downloadReport('xlsx')"
            />
            <q-btn
              outline
              no-caps
              color="maroon"
              icon="picture_as_pdf"
              label="Save as PDF"
              :disable="!report || stale || !!downloading"
              :loading="downloading === 'pdf'"
              @click="downloadReport('pdf')"
            />
          </div>
        </div>

        <q-banner
          v-if="stale"
          dense
          rounded
          class="bg-amber-1 text-brown-9 q-mb-md no-print"
        >
          <template #avatar>
            <q-icon name="info" color="amber-9" />
          </template>
          The filters or contents changed. Click
          <strong>Generate Report</strong> to update this report.
        </q-banner>

        <div
          v-if="generating && !report"
          class="column items-center text-grey-6 q-pa-xl"
        >
          <q-spinner color="maroon" size="40px" />
          <div class="text-caption q-mt-sm">Generating report...</div>
        </div>

        <!-- The document itself (also what gets printed or saved as PDF) -->
        <div v-else-if="report" ref="reportDocument" class="report-document">
          <div class="doc-header">
            <img src="/icons/capstone-logo.png" alt="" class="doc-logo" />
            <div>
              <div class="doc-university">
                Mindanao State University – Main Campus
              </div>
              <div class="doc-office">Office of the University Registrar</div>
              <div class="doc-system">Student Data Visualization System</div>
            </div>
          </div>

          <div class="doc-title">Student Population Report</div>
          <div class="doc-term">{{ report.termLabel }}</div>

          <!-- What the user chose: the filters and the checked contents -->
          <div class="doc-params">
            <div class="doc-params__col">
              <div class="doc-params__heading">Filters Applied</div>
              <table class="doc-params__table">
                <tbody>
                  <tr>
                    <td>Term</td>
                    <td>{{ report.termLabel }}</td>
                  </tr>
                  <tr v-for="item in report.filterItems" :key="item.label">
                    <td>{{ item.label }}</td>
                    <td>{{ item.value }}</td>
                  </tr>
                  <tr v-if="!report.filterItems.length">
                    <td colspan="2" class="text-grey-7">
                      No other filters (all students in the term)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="doc-params__col">
              <div class="doc-params__heading">Report Contents</div>
              <ol v-if="report.contents.length" class="doc-params__list">
                <li v-for="part in report.contents" :key="part">
                  {{ part }}
                </li>
              </ol>
              <div v-else class="text-grey-7">Nothing selected</div>
            </div>
          </div>

          <div class="doc-meta">
            <span class="doc-meta__label">Generated:</span>
            {{ report.generatedAt }} by {{ report.generatedBy }} ·
            <span class="doc-meta__label">Students in this report:</span>
            {{ formatNumber(report.total) }}
          </div>

          <div v-if="report.stats" class="doc-summary-title">
            <span class="doc-summary-title__number">1</span>
            Summary Totals
          </div>
          <div v-if="report.stats" class="doc-stats">
            <div
              v-for="stat in report.stats"
              :key="stat.label"
              class="doc-stat"
            >
              <q-icon
                :name="stat.icon"
                size="22px"
                :style="{ color: stat.color }"
              />
              <div>
                <div class="doc-stat__value">{{ stat.value }}</div>
                <div class="doc-stat__label">{{ stat.label }}</div>
              </div>
            </div>
          </div>

          <ReportSection
            v-for="(section, index) in report.sections"
            :key="section.key"
            :number="index + (report.stats ? 2 : 1)"
            v-bind="section"
            :total="report.total"
          />

          <div
            v-if="!report.stats && !report.sections.length"
            class="text-center text-grey-7 q-pa-lg"
          >
            Nothing was selected under <strong>Include in Report</strong>.
          </div>

          <div class="doc-signatories">
            <div class="doc-signatory">
              <div class="doc-signatory__line">{{ report.generatedBy }}</div>
              <div class="doc-signatory__role">Prepared by</div>
            </div>
            <div class="doc-signatory">
              <div class="doc-signatory__line">&nbsp;</div>
              <div class="doc-signatory__role">
                Noted by: University Registrar
              </div>
            </div>
          </div>
        </div>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { Chart } from 'chart.js'
import StudentFilterForm from '../components/explore/StudentFilterForm.vue'
import ActiveFilterChips from '../components/explore/ActiveFilterChips.vue'
import ReportSection from '../components/reports/ReportSection.vue'
import { useQuasar } from 'quasar'
import { useAuthStore } from '../stores/authStore'
import { downloadReportExcel } from '../data/reportExcel'
import { downloadReportPdf } from '../data/reportPdf'
import { GPA_FIELDS, getGpaDistribution } from '../data/gpaData'
import { logActivity } from '../services/activityLogService.js'
import {
  END_STATUSES,
  OFF_SEM_STATUS,
  SEXES,
  createFilters,
  endStatusOf,
  loadTerms,
  queryStudents,
  countByTerm
} from '../data/studentData'
import { countExpectedToReturn } from '../services/stoppedStudentService.js'
import {
  breakdown,
  topWithOthers,
  describeFilters,
  termLabel
} from '../data/reportData'
import {
  loadSummaryReport,
  summaryCountByTerm,
  summaryUnavailable
} from '../data/summaryReportData'

const $q = useQuasar()
const authStore = useAuthStore()

// Roles that can't read individual records (Policy Makers) get reports built
// from the per-term summaries, which filter by academic unit or by home
// address, not both (see data/summaryReportData.js)
const summaryOnly = computed(() => !authStore.can('viewStudentRecords'))

const formatNumber = n => n.toLocaleString('en-US')

const GENDER_COLORS = ['#2563eb', '#ec4899']

// ---- Filters (which students) ----
const filters = ref(createFilters())

// ---- Contents (which parts of the report) ----
// The academic and address breakdowns go one level below the chosen filter
// (no college → by college, college → by department, and so on). A part is
// unavailable when a filter leaves only one value in it (e.g. one gender).
function academicLevel(f) {
  if (!f.college) return { category: 'college', label: 'College' }
  if (!f.department) return { category: 'department', label: 'Department' }
  if (!f.program) return { category: 'program', label: 'Program' }
  return null
}

function addressLevel(f) {
  if (!f.region) return { category: 'region', label: 'Region' }
  if (!f.division) return { category: 'division', label: 'Province / City' }
  if (!f.city) return { category: 'city', label: 'City / Municipality' }
  return null
}

const PARTS = [
  {
    key: 'summary',
    label: 'Summary totals',
    note: () => 'Total, male, female, average age'
  },
  {
    key: 'academic',
    label: 'By College / Department / Program',
    note: f => {
      const level = academicLevel(f)
      return level
        ? `Shows by ${level.label.toLowerCase()}`
        : 'One program is selected'
    },
    disabled: f => !academicLevel(f)
  },
  {
    key: 'yearLevel',
    label: 'By Year Level',
    note: f => (f.yearLevel ? 'One year level is selected' : '1st to 4th year'),
    disabled: f => !!f.yearLevel
  },
  {
    key: 'sex',
    label: 'By Gender',
    note: f => (f.sex ? 'One gender is selected' : 'Male and female'),
    disabled: f => !!f.sex
  },
  {
    key: 'ageGroup',
    label: 'By Age Group',
    note: f =>
      f.ageMin != null && f.ageMin === f.ageMax
        ? 'One age is selected'
        : '17–18 up to 25+',
    disabled: f => f.ageMin != null && f.ageMin === f.ageMax
  },
  {
    key: 'address',
    label: 'By Home Address',
    note: f => {
      const level = addressLevel(f)
      return level
        ? `Shows by ${level.label.toLowerCase()}`
        : 'One city / municipality is selected'
    },
    disabled: f => !addressLevel(f)
  },
  {
    key: 'trend',
    label: 'Enrollment Trend',
    note: () => 'Student count per term'
  },
  {
    key: 'grades',
    label: 'Academic Performance (GPA and CGPA)',
    note: () => 'Students per GPA and CGPA range'
  },
  {
    key: 'status',
    label: 'Enrollment Status (Retention)',
    note: () => 'Status, standing, end of semester, retention'
  },
  {
    key: 'graduates',
    label: 'Graduates',
    note: () => 'Per program, male and female'
  }
]

const included = ref(PARTS.map(part => part.key))

// Why a part can't be included with filters `f`, or null if it can
function unavailableReason(part, f) {
  if (summaryOnly.value) {
    const reason = summaryUnavailable(part.key, f)
    if (reason) return reason
  }
  return part.disabled?.(f) ? part.note(f) : null
}

const partOptions = computed(() =>
  PARTS.map(part => {
    const reason = unavailableReason(part, filters.value)
    return {
      key: part.key,
      label: part.label,
      note: reason ?? part.note(filters.value),
      disabled: !!reason
    }
  })
)

function selectAll() {
  included.value = PARTS.map(part => part.key)
}

// ---- Report ----
const generating = ref(false)
const report = ref(null)
const stale = ref(false)
const previewCard = ref(null)
// Briefly true after Generate Report, to play the "new report" animation
const highlight = ref(false)
let highlightTimer

// `source` gives the rows for each breakdown (see loadRecordSource() and
// loadSummarySource() below)
function buildSections(snapshot, wanted, source) {
  const sections = []
  const has = key =>
    wanted.includes(key) &&
    !unavailableReason(
      PARTS.find(part => part.key === key),
      snapshot
    )

  if (has('academic')) {
    const level = academicLevel(snapshot)
    sections.push({
      key: 'academic',
      title: `Student Population by ${level.label}`,
      columnLabel: level.label,
      chart: 'hbar',
      rows: source.rows(level.category)
    })
  }
  if (has('yearLevel')) {
    sections.push({
      key: 'yearLevel',
      title: 'Student Population by Year Level',
      columnLabel: 'Year Level',
      rows: source.rows('yearLevel')
    })
  }
  if (has('sex')) {
    const rows = source.rows('sex')
    sections.push({
      key: 'sex',
      title: 'Student Population by Gender',
      columnLabel: 'Gender',
      chart: 'doughnut',
      colors: rows.map(row => GENDER_COLORS[SEXES.indexOf(row.label)]),
      rows
    })
  }
  if (has('ageGroup')) {
    sections.push({
      key: 'ageGroup',
      title: 'Student Population by Age Group',
      columnLabel: 'Age Group',
      rows: source.rows('ageGroup')
    })
  }
  if (has('address')) {
    const level = addressLevel(snapshot)
    sections.push({
      key: 'address',
      title: `Student Population by Home Address (${level.label})`,
      columnLabel: level.label,
      chart: 'hbar',
      rows: topWithOthers(source.rows(level.category), 10)
    })
  }
  if (has('trend')) {
    sections.push({
      key: 'trend',
      title: 'Enrollment Trend',
      columnLabel: 'Term',
      chart: 'line',
      showPercent: false,
      rows: source.trend.map(term => ({
        id: term.key,
        label: term.label,
        total: term.count
      }))
    })
  }

  if (has('grades')) {
    for (const field of GPA_FIELDS) {
      sections.push({
        key: `grades-${field.key}`,
        title: `Students by ${field.label} (${field.key === 'gpa' ? 'This Term' : 'Cumulative'})`,
        columnLabel: `${field.label} Range`,
        rows: source.gpaRows(field.key)
      })
    }
  }

  if (has('status')) {
    const { status } = source
    sections.push(
      {
        key: 'enrollmentStatus',
        title: 'Students by Enrollment Status',
        columnLabel: 'Enrollment Status',
        rows: status.enrollmentStatus
      },
      {
        key: 'standing',
        title: 'Regular and Irregular Students',
        columnLabel: 'Standing',
        chart: 'doughnut',
        colors: STANDING_COLORS,
        rows: status.standing
      },
      {
        key: 'endStatus',
        title: 'Students by Status at End of Semester',
        columnLabel: 'Status',
        rows: status.endStatus
      },
      retentionSection(snapshot, status.retention)
    )
  }
  if (has('graduates')) {
    const rows = source.graduates
    const sum = index =>
      rows.reduce((total, row) => total + row.values[index], 0)
    sections.push({
      key: 'graduates',
      title: 'Graduates by Program',
      columnLabel: 'Program',
      columns: ['College', 'Male', 'Female', 'Total'],
      rows,
      totalRow: rows.length ? ['', sum(1), sum(2), sum(3)] : null,
      emptyNote: 'None of these students graduated this term.'
    })
  }
  return sections
}

const STANDING_COLORS = ['#800000', '#d97706']

// Of the students expected back next semester (not graduated, not on LOA,
// not in their program's last semester; the same rule as Off Sem), how
// many enrolled again. `retention` is { returned, offSem }, null while the
// next semester isn't uploaded, or undefined when the source can't tell
// (the summary report).
function retentionSection(snapshot, retention) {
  const section = {
    key: 'retention',
    title: 'Retention to the Next Semester',
    columnLabel: 'Students',
    columns: ['Count']
  }
  if (retention === undefined) {
    return { ...section, pending: 'It needs the individual student records.' }
  }
  if (snapshot.status) {
    return {
      ...section,
      pending:
        'Not available with a Status filter. Clear the Status filter to see it.'
    }
  }
  if (retention === null) {
    return {
      ...section,
      pending: 'Available once the next semester’s records are uploaded.'
    }
  }
  const { returned, offSem } = retention
  const expected = returned + offSem
  return {
    ...section,
    rows: [
      {
        id: 'expected',
        label: 'Expected back next semester',
        values: [expected]
      },
      { id: 'returned', label: 'Enrolled next semester', values: [returned] },
      {
        id: 'offSem',
        label: 'Did not enroll (off sem)',
        values: [offSem]
      },
      {
        id: 'rate',
        label: 'Retention rate',
        values: [
          expected ? `${((returned / expected) * 100).toFixed(1)}%` : '—'
        ]
      }
    ]
  }
}

// Rows { id, label, total } counting `students` by `value(student)`: the
// labels in `order` first, then the most common
function countBy(students, value, order = []) {
  const counts = new Map()
  for (const student of students) {
    const label = value(student) || 'Not stated'
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  const rank = label =>
    order.includes(label) ? order.indexOf(label) : order.length
  return [...counts]
    .map(([label, total]) => ({ id: label, label, total }))
    .sort(
      (a, b) =>
        rank(a.label) - rank(b.label) ||
        b.total - a.total ||
        a.label.localeCompare(b.label)
    )
}

// The enrollment status part from the individual records
async function recordStatus(snapshot, students) {
  const [offSem, returned] = await Promise.all([
    // Off sem students are left out of `students`; the same filters find them
    queryStudents({ ...snapshot, status: OFF_SEM_STATUS }),
    countExpectedToReturn(students, snapshot.term)
  ])
  return {
    enrollmentStatus: countBy(students, student => student.enrollmentStatus),
    standing: countBy(students, student => student.standing, [
      'Regular',
      'Irregular'
    ]),
    endStatus: countBy(students, endStatusOf, END_STATUSES),
    retention: returned === null ? null : { returned, offSem: offSem.length }
  }
}

// Graduates per program, by college then most graduates first:
// [{ id, label: program, values: [college, male, female, total] }]
function graduateRows(students) {
  const groups = new Map()
  for (const student of students) {
    if (endStatusOf(student) !== 'Graduated') continue
    const id = `${student.collegeLabel}|${student.programSlug}`
    let group = groups.get(id)
    if (!group) {
      group = {
        id,
        label: student.programLabel || 'Not stated',
        college: student.collegeLabel || '—',
        male: 0,
        female: 0
      }
      groups.set(id, group)
    }
    group[student.sex === 'Male' ? 'male' : 'female']++
  }
  return [...groups.values()]
    .sort(
      (a, b) =>
        a.college.localeCompare(b.college) ||
        b.male + b.female - (a.male + a.female) ||
        a.label.localeCompare(b.label)
    )
    .map(group => ({
      id: group.id,
      label: group.label,
      values: [
        group.college,
        group.male,
        group.female,
        group.male + group.female
      ]
    }))
}

async function generate() {
  generating.value = true
  try {
    report.value = await buildReport({ ...filters.value }, [...included.value])
    stale.value = false
    return true
  } catch (error) {
    // Keep the previous report (if any) so the page doesn't go blank
    console.error('Report generation failed:', error)
    $q.notify({
      type: 'negative',
      message: "Couldn't generate the report. Please try again."
    })
  } finally {
    generating.value = false
  }
  return false
}

// The Generate Report button: generates, then scrolls down to the report
async function generateAndShow() {
  if (!(await generate())) return
  await nextTick()
  previewCard.value?.$el.scrollIntoView({ behavior: 'smooth', block: 'start' })

  // Restart the animation even if Generate is clicked again quickly
  clearTimeout(highlightTimer)
  highlight.value = false
  await nextTick()
  highlight.value = true
  highlightTimer = setTimeout(() => (highlight.value = false), 1600)
}

// Where a report's numbers come from:
// { total, male, female, averageAge, rows(category), gpaRows(field), trend,
//   status, graduates, filterItems } (status: see recordStatus()). `male`/`female` are null and `averageAge` undefined when
// the source can't tell them (the summary report with some filters).

// The individual student records
async function loadRecordSource(snapshot, wanted) {
  const [students, trend] = await Promise.all([
    queryStudents(snapshot),
    wanted.includes('trend') ? countByTerm(snapshot) : []
  ])
  const count = sex => students.filter(student => student.sex === sex).length
  const status = wanted.includes('status')
    ? await recordStatus(snapshot, students)
    : null
  return {
    status,
    graduates: wanted.includes('graduates') ? graduateRows(students) : [],
    total: students.length,
    male: count('Male'),
    female: count('Female'),
    averageAge: students.length
      ? students.reduce((sum, student) => sum + student.age, 0) /
        students.length
      : null,
    rows: category => breakdown(students, category),
    gpaRows: field =>
      getGpaDistribution(students, field).map(range => ({
        id: range.label,
        label: range.label,
        total: range.value
      })),
    trend,
    filterItems: describeFilters(snapshot, students)
  }
}

// The per-term summaries, for roles that can't read individual records
async function loadSummarySource(snapshot, wanted) {
  await loadTerms()
  const [data, trend] = await Promise.all([
    loadSummaryReport(snapshot),
    wanted.includes('trend') ? summaryCountByTerm(snapshot) : []
  ])
  return {
    ...data,
    rows: category => data.rows[category] ?? [],
    gpaRows: field => data.gpaRows[field] ?? [],
    trend,
    // The place names stand in for the student record describeFilters()
    // reads them from
    filterItems: describeFilters(snapshot, [data.names])
  }
}

async function buildReport(snapshot, wanted) {
  const source = summaryOnly.value
    ? await loadSummarySource(snapshot, wanted)
    : await loadRecordSource(snapshot, wanted)

  const sections = buildSections(snapshot, wanted, source)
  const hasSummary = wanted.includes('summary')

  return {
    termLabel: termLabel(snapshot.term),
    // Listed in the order they appear in the report
    contents: [
      ...(hasSummary ? ['Summary Totals'] : []),
      ...sections.map(section => section.title)
    ],
    filterItems: source.filterItems,
    generatedAt: new Date().toLocaleString('en-PH', {
      dateStyle: 'long',
      timeStyle: 'short'
    }),
    generatedBy: authStore.user?.displayName || 'User',
    total: source.total,
    stats: hasSummary ? summaryStats(source) : null,
    sections
  }
}

// The Summary Totals tiles; the summary report leaves out what it can't tell
function summaryStats(source) {
  const stats = [
    {
      label: 'Total Students',
      value: formatNumber(source.total),
      icon: 'groups',
      color: '#800000'
    }
  ]
  if (source.male != null) {
    stats.push(
      {
        label: 'Male',
        value: formatNumber(source.male),
        icon: 'male',
        color: GENDER_COLORS[0]
      },
      {
        label: 'Female',
        value: formatNumber(source.female),
        icon: 'female',
        color: GENDER_COLORS[1]
      }
    )
  }
  if (source.averageAge !== undefined) {
    stats.push({
      label: 'Average Age',
      value: source.averageAge == null ? '—' : source.averageAge.toFixed(1),
      icon: 'cake',
      color: '#b45309'
    })
  }
  return stats
}

watch(
  [filters, included],
  () => {
    if (report.value) stale.value = true
  },
  { deep: true }
)

// Printing shows only the report document (see the unscoped styles below).
// The class is only present while this page is open, so printing any other
// page is unaffected.
// Charts are sized for the screen; resize them to the paper width before
// printing and back to the screen afterwards.
const resizeCharts = () =>
  Object.values(Chart.instances).forEach(chart => chart.resize())

onMounted(() => {
  document.body.classList.add('reports-print-mode')
  window.addEventListener('beforeprint', resizeCharts)
  window.addEventListener('afterprint', resizeCharts)
})
onUnmounted(() => {
  clearTimeout(highlightTimer)
  document.body.classList.remove('reports-print-mode')
  window.removeEventListener('beforeprint', resizeCharts)
  window.removeEventListener('afterprint', resizeCharts)
})

// ---- Excel / PDF download ----
const reportDocument = ref(null)
// The format being downloaded right now ('xlsx' or 'pdf'), for the spinners
const downloading = ref('')

// The PDF reuses the charts already drawn on the page, one per section (null
// for a section without one); ReportSection renders them in the same order
function chartImages() {
  const sections = reportDocument.value.querySelectorAll('.report-section')
  return report.value.sections.map((_, index) => {
    const canvas = sections[index]?.querySelector('canvas')
    return canvas
      ? {
          dataUrl: canvas.toDataURL('image/png'),
          width: canvas.width,
          height: canvas.height
        }
      : null
  })
}

async function downloadReport(format) {
  downloading.value = format
  const snapshot = report.value
  const formatName = format === 'pdf' ? 'PDF' : 'Excel'
  const fileName = `Student-Population-Report-${snapshot.termLabel.replace(/[^A-Za-z0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.${format}`
  const targetLabel = `Student Population Report — ${snapshot.termLabel}`

  try {
    if (format === 'pdf') {
      const logo = reportDocument.value.querySelector('.doc-logo')
      await downloadReportPdf(snapshot, fileName, {
        charts: chartImages(),
        logo: logo?.complete && logo.naturalWidth ? logo : null
      })
    } else {
      await downloadReportExcel(snapshot, fileName)
    }

    await logActivity({
      action: 'report.export',
      status: 'success',
      description: `Downloaded the student population report (${formatName}) for ${snapshot.termLabel}`,
      targetType: 'report',
      targetId: 'student-population',
      targetLabel,
      // The filters are stored as the readable list already shown in the
      // report, so the log doesn't duplicate the filter logic
      details: {
        reportName: 'Student Population Report',
        fileName,
        format,
        term: snapshot.termLabel,
        totalStudents: snapshot.total,
        filters: snapshot.filterItems
      }
    })
  } catch (error) {
    console.error(`${formatName} download failed:`, error)

    await logActivity({
      action: 'report.export',
      status: 'failed',
      description: `Failed to download the student population report (${formatName}) for ${snapshot.termLabel}`,
      targetType: 'report',
      targetId: 'student-population',
      targetLabel,
      details: {
        reportName: 'Student Population Report',
        fileName,
        format,
        term: snapshot.termLabel,
        filters: snapshot.filterItems,
        error: error.message || 'Unknown error'
      }
    })

    $q.notify({
      type: 'negative',
      message: `Couldn't create the ${formatName} file. Please try again.`
    })
  } finally {
    downloading.value = ''
  }
}
</script>

<style scoped>
.border-radius-12 {
  border-radius: 12px;
}

/* Room for the page header when scrolled to after Generate Report */
.report-preview-card {
  scroll-margin-top: 90px;
}

/* After Generate Report: the card glows maroon and the report slides up */
.report-preview-card--new {
  animation: report-glow 1.6s ease-out;
}

.report-preview-card--new .report-document {
  animation: report-rise 0.6s ease-out 0.25s backwards;
}

@keyframes report-glow {
  0%,
  30% {
    box-shadow: 0 0 0 3px rgba(128, 0, 0, 0.45);
  }
  100% {
    box-shadow: 0 0 0 3px rgba(128, 0, 0, 0);
  }
}

@keyframes report-rise {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* No motion for users who turned animations off in their device settings */
@media (prefers-reduced-motion: reduce) {
  .report-preview-card--new,
  .report-preview-card--new .report-document {
    animation: none;
  }
}

.report-card {
  background: #ffffff;
  border: 1px solid #eaedf3;
}

.section-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 1.15rem;
  font-weight: 700;
  color: #212121;
  margin-bottom: 16px;
}

.contents-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 12px 20px;
}

.contents-note {
  margin-left: 28px;
  font-size: 0.75rem;
  color: #757575;
}

/* ---- The report document ---- */
.report-document {
  max-width: 1000px;
  margin: 0 auto;
  padding: 32px 40px;
  background: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  color: #212121;
}

@media screen and (max-width: 600px) {
  .report-document {
    padding: 20px 16px;
  }
}

.doc-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding-bottom: 12px;
  border-bottom: 2px solid var(--msu-maroon);
  text-align: center;
}

.doc-logo {
  width: 56px;
  height: 56px;
  object-fit: contain;
}

.doc-university {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--msu-maroon);
}

.doc-office {
  font-size: 0.95rem;
  font-weight: 600;
}

.doc-system {
  font-size: 0.8rem;
  color: #616161;
}

.doc-title {
  margin-top: 20px;
  text-align: center;
  font-size: 1.15rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.02em;
}

.doc-term {
  text-align: center;
  font-size: 0.95rem;
  color: #424242;
  margin-bottom: 16px;
}

.doc-params {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  padding: 12px 16px;
  margin-bottom: 10px;
  border: 1px solid #e0e0e0;
  border-left: 4px solid var(--msu-maroon);
  border-radius: 6px;
  background: #fcfafa;
  font-size: 0.82rem;
  break-inside: avoid;
}

@media screen and (max-width: 760px) {
  .doc-params {
    grid-template-columns: 1fr;
  }
}

.doc-params__heading {
  margin-bottom: 6px;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--msu-maroon);
}

.doc-params__table {
  width: 100%;
  border-collapse: collapse;
}

.doc-params__table td {
  padding: 3px 0;
  vertical-align: top;
  border-bottom: 1px dotted #d6d6d6;
}

.doc-params__table td:first-child {
  width: 40%;
  padding-right: 8px;
  font-weight: 600;
  color: #424242;
}

.doc-params__list {
  margin: 0;
  padding-left: 20px;
  line-height: 1.7;
}

.doc-meta {
  font-size: 0.8rem;
  color: #424242;
  margin-bottom: 16px;
  line-height: 1.6;
}

.doc-meta__label {
  font-weight: 700;
}

/* Same look as the numbered titles in ReportSection.vue */
.doc-summary-title {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 18px;
  margin-bottom: 12px;
  border-top: 1px solid #e0e0e0;
  font-size: 1rem;
  font-weight: 700;
}

.doc-summary-title__number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--msu-maroon);
  color: #ffffff;
  font-size: 0.8rem;
}

.doc-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 8px;
}

@media screen and (max-width: 760px) {
  .doc-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.doc-stat {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  background: #fcfafa;
}

.doc-stat__value {
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.1;
}

.doc-stat__label {
  font-size: 0.75rem;
  color: #616161;
}

.doc-signatories {
  display: flex;
  justify-content: space-between;
  gap: 32px;
  margin-top: 40px;
  padding-top: 24px;
  border-top: 1px solid #e0e0e0;
  break-inside: avoid;
}

.doc-signatory {
  flex: 1;
  max-width: 280px;
  text-align: center;
  font-size: 0.85rem;
}

.doc-signatory__line {
  border-bottom: 1px solid #424242;
  padding-bottom: 2px;
  font-weight: 600;
}

.doc-signatory__role {
  margin-top: 4px;
  color: #616161;
}
</style>

<style>
/* Print only the report document while the Reports page is open. Everything
   else is removed from the layout (not just hidden), so the report starts at
   the top of the first page and no blank pages are left over. */
@page report {
  size: A4 portrait;
  margin: 12mm;
}

@media print {
  body.reports-print-mode .q-header,
  body.reports-print-mode .q-drawer-container,
  body.reports-print-mode .q-drawer,
  body.reports-print-mode .no-print {
    display: none !important;
  }

  /* Quasar sets these inline for the header and sidebar */
  body.reports-print-mode .q-layout,
  body.reports-print-mode .q-page {
    min-height: 0 !important;
  }

  body.reports-print-mode .q-page-container {
    padding: 0 !important;
  }

  body.reports-print-mode .q-page {
    padding: 0 !important;
    background: #ffffff !important;
  }

  body.reports-print-mode .report-preview-card,
  body.reports-print-mode .report-preview-card > .q-card__section {
    padding: 0;
    border: none;
    box-shadow: none;
    background: transparent;
  }

  body.reports-print-mode .report-document {
    page: report;
    max-width: none;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: 0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Keep charts inside their column while they resize to the paper */
  body.reports-print-mode .report-document canvas {
    max-width: 100% !important;
  }
}
</style>
