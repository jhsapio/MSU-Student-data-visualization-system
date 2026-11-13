<template>
  <div>
    <q-input
      v-model="search"
      dense
      outlined
      clearable
      placeholder="Search barangay..."
      class="q-mb-md"
    >
      <template #prepend>
        <q-icon name="search" />
      </template>
    </q-input>

    <q-table
      v-model:pagination="pagination"
      flat
      bordered
      :rows="filteredRows"
      :columns="columns"
      row-key="code"
      :rows-per-page-options="[25, 50, 100, 0]"
      no-data-label="No barangays found."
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
        <q-tr
          :props="props"
          class="row-enter"
          :style="{ '--row': props.rowIndex }"
        >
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
          <q-td key="studentCount" :props="props">
            <div class="row items-center no-wrap q-gutter-x-sm">
              <span class="text-weight-bold">{{
                formatNumber(props.row.studentCount)
              }}</span>
              <q-btn
                v-if="canViewStudents && props.row.studentCount > 0"
                flat
                dense
                no-caps
                size="sm"
                color="maroon"
                icon="group"
                label="View students"
                class="view-students-btn"
                @click="emit('view-students', props.row)"
              />
            </div>
          </q-td>
          <q-td key="percentage" :props="props">
            <div class="row items-center no-wrap justify-end">
              <span class="q-mr-sm text-weight-medium">
                <AnimatedNumber
                  v-if="props.rowIndex < 15"
                  :value="Number(props.row.percentage)"
                  :format="n => n.toFixed(1) + '%'"
                />
                <template v-else>{{ props.row.percentage }}%</template>
              </span>
              <div class="mini-bar-track">
                <div
                  class="mini-bar-fill bar-enter"
                  :style="{ width: props.row.percentage + '%' }"
                ></div>
              </div>
            </div>
          </q-td>
        </q-tr>
      </template>
    </q-table>
  </div>
</template>

<script setup>
import AnimatedNumber from '../AnimatedNumber.vue'
import { computed, ref } from 'vue'

const props = defineProps({
  barangays: { type: Array, required: true },
  total: { type: Number, required: true },
  // Show a "View students" button on each barangay
  canViewStudents: { type: Boolean, default: false }
})

const emit = defineEmits(['view-students'])

const formatNumber = n => n.toLocaleString('en-US')

const search = ref('')
const pagination = ref({
  rowsPerPage: 25,
  sortBy: 'studentCount',
  descending: true
})

const columns = [
  {
    name: 'name',
    label: 'Barangay',
    field: 'name',
    align: 'left',
    sortable: true
  },
  {
    name: 'studentCount',
    label: 'Students',
    field: 'studentCount',
    align: 'left',
    sortable: true
  },
  {
    name: 'percentage',
    label: 'Percentage',
    field: row => Number(row.percentage),
    align: 'right',
    sortable: true
  }
]

const rows = computed(() =>
  props.barangays.map(barangay => ({
    ...barangay,
    percentage: props.total
      ? ((barangay.studentCount / props.total) * 100).toFixed(1)
      : '0.0'
  }))
)

const filteredRows = computed(() => {
  const query = (search.value || '').trim().toLowerCase()
  if (!query) return rows.value
  return rows.value.filter(row => row.name.toLowerCase().includes(query))
})
</script>

<style scoped>
.custom-table {
  border-radius: 8px;
  overflow: hidden;
}

.view-students-btn {
  font-weight: 500;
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
  background-color: #800000;
  transition: width 0.4s ease;
}
</style>
