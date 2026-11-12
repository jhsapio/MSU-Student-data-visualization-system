<template>
  <section class="report-section">
    <div class="report-section__title">
      <span class="report-section__number">{{ number }}</span>
      {{ title }}
    </div>

    <!-- No data yet: the section is listed so the report's structure is
         complete, and fills in once student records include this field -->
    <div v-if="pending" class="report-section__pending">
      <q-icon name="hourglass_empty" size="22px" />
      <div>
        <div class="text-weight-bold">No data yet</div>
        <div>{{ pending }}</div>
      </div>
    </div>

    <div v-else-if="rows.length === 0" class="report-section__pending">
      <q-icon name="info" size="22px" />
      <div>{{ emptyNote || 'No students match the filters.' }}</div>
    </div>

    <!-- A table only: label + one value per column -->
    <table v-else-if="columns" class="report-section__table">
      <thead>
        <tr>
          <th class="text-left">{{ columnLabel }}</th>
          <th
            v-for="(column, index) in columns"
            :key="column"
            :class="isText(index) ? 'text-left' : 'text-right'"
          >
            {{ column }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.id">
          <td>{{ row.label }}</td>
          <td
            v-for="(value, index) in row.values"
            :key="index"
            :class="isText(index) ? 'text-left' : 'text-right'"
          >
            {{ formatValue(value) }}
          </td>
        </tr>
      </tbody>
      <tfoot v-if="totalRow">
        <tr>
          <td>Total</td>
          <td
            v-for="(value, index) in totalRow"
            :key="index"
            :class="isText(index) ? 'text-left' : 'text-right'"
          >
            {{ formatValue(value) }}
          </td>
        </tr>
      </tfoot>
    </table>

    <div v-else class="report-section__body">
      <div
        class="report-section__chart"
        :style="{ height: chartHeight + 'px' }"
      >
        <Doughnut
          v-if="chart === 'doughnut'"
          :data="chartData"
          :options="doughnutOptions"
        />
        <Line
          v-else-if="chart === 'line'"
          :data="chartData"
          :options="lineOptions"
        />
        <Bar v-else :data="chartData" :options="barOptions" />
      </div>

      <table class="report-section__table">
        <thead>
          <tr>
            <th class="text-left">{{ columnLabel }}</th>
            <th class="text-right">Students</th>
            <th v-if="showPercent" class="text-right">%</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id">
            <td>{{ row.label }}</td>
            <td class="text-right">{{ formatNumber(row.total) }}</td>
            <td v-if="showPercent" class="text-right">{{
              percentOf(row.total)
            }}</td>
          </tr>
        </tbody>
        <tfoot v-if="showPercent">
          <tr>
            <td>Total</td>
            <td class="text-right">{{ formatNumber(total) }}</td>
            <td class="text-right">100%</td>
          </tr>
        </tfoot>
      </table>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { Bar, Doughnut, Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip
} from 'chart.js'

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip
)

const props = defineProps({
  number: { type: Number, required: true },
  title: { type: String, required: true },
  // [{ id, label, total }]
  rows: { type: Array, default: () => [] },
  total: { type: Number, default: 0 },
  columnLabel: { type: String, default: '' },
  // 'bar' (vertical), 'hbar' (horizontal), 'doughnut', or 'line'
  chart: { type: String, default: 'bar' },
  // One color per row, or a single color for all of them
  colors: { type: [Array, String], default: '#800000' },
  showPercent: { type: Boolean, default: true },
  // Message shown instead of data when the field isn't in the records yet
  pending: { type: String, default: '' },
  // Shown instead of "No students match the filters." when there are no rows
  emptyNote: { type: String, default: '' },
  // A table without a chart: column headings after `columnLabel`, with
  // `row.values` (and `totalRow`) holding one value per column
  columns: { type: Array, default: null },
  totalRow: { type: Array, default: null }
})

const formatNumber = n => n.toLocaleString('en-US')
const formatValue = value =>
  typeof value === 'number' ? formatNumber(value) : value
// A column of words (e.g. College) is left-aligned; numbers and
// percentages are right-aligned
const isText = index =>
  props.rows.length > 0 &&
  props.rows.every(row => {
    const value = row.values?.[index]
    return typeof value === 'string' && !/^[\d.,]+%?$/.test(value)
  })

function percentOf(count) {
  return props.total ? `${((count / props.total) * 100).toFixed(1)}%` : '0.0%'
}

const chartHeight = computed(() =>
  props.chart === 'hbar' ? Math.max(220, props.rows.length * 26 + 40) : 260
)

const chartData = computed(() => ({
  labels: props.rows.map(row => row.label),
  datasets: [
    {
      data: props.rows.map(row => row.total),
      backgroundColor:
        props.chart === 'line' ? 'rgba(128, 0, 0, 0.12)' : props.colors,
      borderColor: props.chart === 'line' ? '#800000' : undefined,
      borderWidth:
        props.chart === 'doughnut' ? 0 : props.chart === 'line' ? 2 : 0,
      borderRadius:
        props.chart === 'line' || props.chart === 'doughnut' ? 0 : 4,
      fill: props.chart === 'line',
      tension: 0.3,
      pointBackgroundColor: '#800000',
      maxBarThickness: 36
    }
  ]
}))

const tooltipLabel = context => {
  const value = context.parsed.y ?? context.parsed.x ?? context.parsed
  return `${formatNumber(value)} students`
}

const barOptions = computed(() => ({
  indexAxis: props.chart === 'hbar' ? 'y' : 'x',
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  plugins: {
    legend: { display: false },
    tooltip: { callbacks: { label: tooltipLabel } }
  },
  scales: {
    x: { beginAtZero: true, ticks: { precision: 0, autoSkip: false } },
    y: { beginAtZero: true, ticks: { precision: 0, autoSkip: false } }
  }
}))

const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  plugins: {
    legend: { position: 'bottom' },
    tooltip: {
      callbacks: {
        label: context => `${formatNumber(context.parsed)} students`
      }
    }
  }
}

const lineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  plugins: {
    legend: { display: false },
    tooltip: { callbacks: { label: tooltipLabel } }
  },
  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
}
</script>

<style scoped>
.report-section {
  padding: 18px 0;
  border-top: 1px solid #e0e0e0;
  break-inside: avoid;
}

.report-section__title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1rem;
  font-weight: 700;
  margin-bottom: 12px;
}

.report-section__number {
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

.report-section__body {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  gap: 20px;
  align-items: start;
}

@media screen and (max-width: 760px) {
  .report-section__body {
    grid-template-columns: 1fr;
  }
}

.report-section__chart {
  position: relative;
}

.report-section__table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.82rem;
}

.report-section__table th,
.report-section__table td {
  padding: 5px 8px;
  border: 1px solid #d6d6d6;
}

.report-section__table thead th {
  background: #f5f0f0;
}

.report-section__table tfoot td {
  font-weight: 700;
  background: #faf6f6;
}

.report-section__pending {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border: 1px dashed #bdbdbd;
  border-radius: 8px;
  color: #616161;
  font-size: 0.85rem;
  background: #fafafa;
}
</style>
