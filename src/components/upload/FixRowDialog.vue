<template>
  <q-dialog
    :model-value="modelValue"
    persistent
    @update:model-value="emit('update:modelValue', $event)"
  >
    <q-card class="fix-card">
      <q-card-section class="row items-center no-wrap q-pb-sm">
        <q-icon name="build" size="24px" color="maroon" class="q-mr-sm" />
        <div class="col">
          <div class="text-h6 text-weight-bold">Fix row {{ issue?.row }}</div>
          <div class="text-caption text-grey-7">
            Correct the highlighted values, then check the row again. It is
            added to the import only if it passes. The file itself is not
            changed.
          </div>
        </div>
        <q-btn
          flat
          round
          dense
          icon="close"
          aria-label="Close"
          :disable="checking"
          @click="close"
        />
      </q-card-section>

      <q-card-section class="q-pt-none">
        <q-banner dense rounded class="bg-red-1 text-red-10 q-mb-md">
          <template #avatar><q-icon name="error" color="red-8" /></template>
          {{ message }}
        </q-banner>

        <div class="fix-grid">
          <template v-for="field in shownFields" :key="field.key">
            <q-select
              v-if="field.options"
              v-model="form[field.key]"
              :options="field.options"
              :label="field.label"
              :hint="field.hint"
              outlined
              dense
              emit-value
              map-options
              options-dense
              :error="badFields.has(field.key)"
              :error-message="`Check the ${field.label.toLowerCase()}`"
              :class="{ 'fix-grid__wide': field.wide }"
              @update:model-value="onChange(field.key)"
            />
            <q-input
              v-else
              v-model="form[field.key]"
              :label="field.label"
              :hint="field.hint"
              outlined
              dense
              :error="badFields.has(field.key)"
              :error-message="`Check the ${field.label.toLowerCase()}`"
              :class="{ 'fix-grid__wide': field.wide }"
              @update:model-value="onChange(field.key)"
            />
          </template>
        </div>
      </q-card-section>

      <q-card-actions align="right" class="q-px-md q-pb-md">
        <q-btn
          flat
          no-caps
          color="grey-8"
          label="Cancel"
          :disable="checking"
          @click="close"
        />
        <q-btn
          unelevated
          no-caps
          color="maroon"
          icon="fact_check"
          label="Check and add to import"
          :loading="checking"
          @click="submit"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { colleges } from '../../data/collegeData.js'
import { detectColumns } from '../../services/studentImportService.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  // An 'error' issue from the import check (has `raw` and `fields`)
  issue: { type: Object, default: null },
  // Checks the corrected row; resolves to { error } or { ok: true }
  check: { type: Function, required: true }
})
const emit = defineEmits(['update:modelValue'])

const form = ref({})
const badFields = ref(new Set())
const message = ref('')
const checking = ref(false)

const normalize = value =>
  String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

// The file's header for each field; only fields the file has are editable
const columns = computed(() => detectColumns(props.issue?.raw))

const selectedCollege = computed(() => {
  const value = normalize(form.value.college)
  return colleges.find(
    college =>
      normalize(college.name) === value || normalize(college.label) === value
  )
})
const selectedDepartment = computed(() =>
  selectedCollege.value?.departments.find(
    department =>
      normalize(department.label) === normalize(form.value.department)
  )
)

const toOptions = list => list.map(value => ({ label: value, value }))

const fields = computed(() => [
  { key: 'studentId', label: 'Student ID' },
  { key: 'lastName', label: 'Last name' },
  { key: 'firstName', label: 'First name' },
  { key: 'middleName', label: 'Middle name' },
  { key: 'sex', label: 'Sex', options: toOptions(['Male', 'Female']) },
  { key: 'birthdate', label: 'Birthdate', hint: 'YYYY-MM-DD' },
  { key: 'age', label: 'Age' },
  {
    key: 'yearLevel',
    label: 'Year level',
    options: [1, 2, 3, 4, 5].map(n => ({ label: `Year ${n}`, value: `${n}` }))
  },
  { key: 'schoolYear', label: 'School year', hint: 'e.g. 2024-2025' },
  {
    key: 'semester',
    label: 'Semester',
    options: toOptions(['1st Semester', '2nd Semester'])
  },
  {
    key: 'college',
    label: 'College',
    wide: true,
    options: colleges.map(college => ({
      label: `${college.label} – ${college.name}`,
      value: college.name
    }))
  },
  {
    key: 'department',
    label: 'Department',
    wide: true,
    hint: selectedCollege.value ? '' : 'Choose a college first',
    options: toOptions(
      (selectedCollege.value?.departments || []).map(item => item.label)
    )
  },
  {
    key: 'program',
    label: 'Program',
    wide: true,
    hint: selectedDepartment.value ? '' : 'Choose a department first',
    options: toOptions(
      (selectedDepartment.value?.programs || []).map(item => item.label)
    )
  }
])

const shownFields = computed(() =>
  fields.value.filter(field => columns.value[field.key])
)

watch(
  () => [props.modelValue, props.issue],
  ([open, issue]) => {
    if (!open || !issue) return
    const raw = issue.raw || {}
    form.value = Object.fromEntries(
      Object.entries(columns.value)
        .filter(([, header]) => header)
        .map(([field, header]) => [field, String(raw[header] ?? '')])
    )
    // Match the file's college, e.g. a code, to the picker's value
    if (selectedCollege.value) form.value.college = selectedCollege.value.name
    badFields.value = new Set(issue.fields || [])
    message.value = issue.message
  },
  { immediate: true }
)

function onChange(key) {
  badFields.value.delete(key)
  badFields.value = new Set(badFields.value)
  // A new college or department empties the choices below it that no
  // longer belong to it
  if (key === 'college' && !selectedDepartment.value) {
    form.value.department = ''
    form.value.program = ''
  }
  if (
    key === 'department' &&
    !selectedDepartment.value?.programs.some(
      item => normalize(item.label) === normalize(form.value.program)
    )
  ) {
    form.value.program = ''
  }
}

async function submit() {
  const row = { ...props.issue.raw }
  for (const [field, header] of Object.entries(columns.value)) {
    if (header && field in form.value) row[header] = form.value[field]
  }
  checking.value = true
  try {
    const result = await props.check(row)
    if (result.error) {
      message.value = result.error.message
      badFields.value = new Set(result.error.fields || [])
      return
    }
    emit('update:modelValue', false)
  } catch (error) {
    message.value = error.message || 'The row could not be checked.'
  } finally {
    checking.value = false
  }
}

function close() {
  emit('update:modelValue', false)
}
</script>

<style scoped>
.fix-card {
  width: 640px;
  max-width: 95vw;
}

.fix-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 12px;
}

.fix-grid__wide {
  grid-column: 1 / -1;
}

@media (max-width: 599px) {
  .fix-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
