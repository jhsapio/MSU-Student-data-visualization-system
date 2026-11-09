<template>
  <div
    class="filter-form"
    @pointerdown="makeRoomBelow"
    @focusin="makeRoomBelow"
  >
    <div class="filter-form__group">
      <div class="filter-form__group-label">Term &amp; academic unit</div>
      <div class="filter-form__grid">
        <q-select
          v-bind="menuProps"
          :model-value="modelValue.term ?? termOptions[0]?.value"
          :options="termOptions"
          emit-value
          map-options
          dense
          outlined
          options-dense
          bg-color="white"
          label="Term"
          @update:model-value="update({ term: $event })"
        />
        <q-select
          v-bind="menuProps"
          :model-value="modelValue.college"
          :options="collegeOptions"
          :disable="collegeLocked"
          :hint="collegeLocked ? 'Your college' : undefined"
          emit-value
          map-options
          :clearable="!collegeLocked"
          dense
          outlined
          options-dense
          bg-color="white"
          label="College"
          @update:model-value="
            update({ college: $event, department: null, program: null })
          "
        />
        <q-select
          v-bind="menuProps"
          :model-value="modelValue.department"
          :options="departmentOptions"
          :disable="!college"
          emit-value
          map-options
          clearable
          dense
          outlined
          options-dense
          bg-color="white"
          label="Department"
          @update:model-value="update({ department: $event, program: null })"
        />
        <q-select
          v-bind="menuProps"
          :model-value="modelValue.program"
          :options="programOptions"
          :disable="!department"
          emit-value
          map-options
          clearable
          dense
          outlined
          options-dense
          bg-color="white"
          label="Program"
          @update:model-value="update({ program: $event })"
        />
      </div>
    </div>

    <div v-if="summaryOnly" class="filter-form__hint">
      Totals only: filter by college or by home address, one at a time.
    </div>

    <div v-if="!summaryOnly" class="filter-form__group">
      <div class="filter-form__group-label">Student</div>
      <div class="filter-form__grid">
        <q-select
          v-bind="menuProps"
          :model-value="modelValue.sex"
          :options="SEXES"
          clearable
          dense
          outlined
          options-dense
          bg-color="white"
          label="Sex"
          @update:model-value="update({ sex: $event })"
        />
        <q-select
          v-bind="menuProps"
          :model-value="modelValue.yearLevel"
          :options="yearLevelOptions"
          emit-value
          map-options
          clearable
          dense
          outlined
          options-dense
          bg-color="white"
          label="Year level"
          @update:model-value="update({ yearLevel: $event })"
        />
        <q-select
          v-bind="menuProps"
          :model-value="modelValue.status"
          :options="statusOptions"
          emit-value
          map-options
          clearable
          dense
          outlined
          options-dense
          bg-color="white"
          label="Status"
          @update:model-value="update({ status: $event })"
        />
        <div class="filter-form__age">
          <div class="filter-form__age-label">
            Age
            <span class="filter-form__age-value">{{ ageLabel }}</span>
          </div>
          <q-range
            v-model="ageDraft"
            :min="AGE_LIMITS[0]"
            :max="AGE_LIMITS[1]"
            :step="1"
            label
            color="maroon"
            aria-label="Age range"
            @change="onAgeChange"
          />
        </div>
      </div>
    </div>

    <div class="filter-form__group">
      <div class="filter-form__group-label">Home address</div>
      <div class="filter-form__grid">
        <q-select
          v-bind="menuProps"
          :model-value="modelValue.region"
          :options="regionOptions"
          emit-value
          map-options
          clearable
          dense
          outlined
          options-dense
          bg-color="white"
          label="Region"
          :loading="loadingRegions"
          @update:model-value="
            update({ region: $event, division: null, city: null })
          "
        />
        <q-select
          v-bind="menuProps"
          :model-value="modelValue.division"
          :options="divisionOptions.filtered"
          :disable="!modelValue.region"
          emit-value
          map-options
          clearable
          use-input
          input-debounce="0"
          dense
          outlined
          options-dense
          bg-color="white"
          label="Province / city"
          :loading="loadingDivisions"
          @filter="(value, done) => filterOptions(divisionOptions, value, done)"
          @update:model-value="update({ division: $event, city: null })"
        />
        <q-select
          v-bind="menuProps"
          :model-value="modelValue.city"
          :options="cityOptions.filtered"
          :disable="!cityOptions.all.length"
          emit-value
          map-options
          clearable
          use-input
          input-debounce="0"
          dense
          outlined
          options-dense
          bg-color="white"
          label="City / municipality"
          :loading="loadingCities"
          @filter="(value, done) => filterOptions(cityOptions, value, done)"
          @update:model-value="update({ city: $event })"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { scroll } from 'quasar'
import {
  colleges,
  getCollegeSlug,
  getDepartmentSlug,
  getProgramSlug
} from '../../data/collegeData'
import {
  AGE_LIMITS,
  SEXES,
  STUDENT_STATUSES,
  TERMS,
  YEAR_LEVELS,
  loadTerms,
  scopedCollegeSlug
} from '../../data/studentData'
import {
  getRegions,
  getRegionChildren,
  getProvinceChildren
} from '../../data/psgc'

const {
  getScrollTarget,
  getVerticalScrollPosition,
  setVerticalScrollPosition
} = scroll

// Filters object — see createFilters() in src/data/studentData.js
const props = defineProps({
  modelValue: { type: Object, required: true },
  // For reports built from the per-term summaries (Policy Makers): these
  // count students per academic unit or per home address, not both, and
  // can't filter by gender, year level, status, or age. So the Student
  // filters are hidden, and choosing a college clears the address and
  // vice versa.
  summaryOnly: { type: Boolean, default: false },
  // Off sem students have their own page, opened from Custom Search
  // (Reports hides the status)
  hideStopped: { type: Boolean, default: false }
})

const statusOptions = computed(() =>
  props.hideStopped
    ? STUDENT_STATUSES.filter(status => status.value !== 'stopped')
    : STUDENT_STATUSES
)
const emit = defineEmits(['update:modelValue'])

const NO_ACADEMIC = { college: null, department: null, program: null }
const NO_ADDRESS = { region: null, division: null, city: null }

// Clearing a parent filter (e.g. college) is done by the caller passing
// null for its children in the same patch.
const update = patch => {
  let exclusive = {}
  if (props.summaryOnly && patch.college) exclusive = NO_ADDRESS
  if (props.summaryOnly && patch.region) exclusive = NO_ACADEMIC
  emit('update:modelValue', { ...props.modelValue, ...exclusive, ...patch })
}

// ---- Dropdown placement ----
// Quasar flips a dropdown above its field when there is more room up
// there, which is always the case near the bottom of the page. To keep
// every list opening below (like the college search), scroll the page to
// make room before one opens, then cap the list to the space left below
// the field so it always fits there and never flips.
const MENU_ROOM = 260
const MENU_GAP = 12
const menuMaxHeight = ref(MENU_ROOM)

const menuProps = computed(() => ({
  menuAnchor: 'bottom left',
  menuSelf: 'top left',
  popupContentClass: 'filter-form__menu',
  popupContentStyle: { '--filter-menu-max-height': `${menuMaxHeight.value}px` }
}))

function makeRoomBelow(event) {
  const field = event.target.closest('.q-field')
  // the clear (x) button doesn't open the list
  if (!field || event.target.closest('.q-field__focusable-action')) return

  const viewportHeight = document.documentElement.clientHeight
  let spaceBelow =
    viewportHeight - field.getBoundingClientRect().bottom - MENU_GAP

  if (spaceBelow < MENU_ROOM) {
    const target = getScrollTarget(field)
    const before = getVerticalScrollPosition(target)
    setVerticalScrollPosition(target, before + MENU_ROOM - spaceBelow)
    // the page may not scroll that far (e.g. the card is at its very end)
    spaceBelow += getVerticalScrollPosition(target) - before
  }

  menuMaxHeight.value = Math.max(Math.floor(spaceBelow), 0)
}

// ---- Term & academic unit ----
// The uploaded terms, newest first
loadTerms()
const termOptions = computed(() =>
  TERMS.map(term => ({ label: term.label, value: term.key }))
)

// Faculty only see their own college's students, so its filter is fixed
const collegeLocked = computed(() => scopedCollegeSlug() !== null)

const collegeOptions = colleges.map(college => ({
  label: `${college.label} — ${college.name}`,
  value: getCollegeSlug(college)
}))

const college = computed(() =>
  colleges.find(c => getCollegeSlug(c) === props.modelValue.college)
)
const department = computed(() =>
  college.value?.departments.find(
    d => getDepartmentSlug(d) === props.modelValue.department
  )
)

const departmentOptions = computed(() =>
  (college.value?.departments ?? []).map(d => ({
    label: d.label,
    value: getDepartmentSlug(d)
  }))
)
const programOptions = computed(() =>
  (department.value?.programs ?? []).map(p => ({
    label: p.label,
    value: getProgramSlug(p)
  }))
)

// ---- Student ----
const yearLevelOptions = YEAR_LEVELS.map((label, i) => ({
  label,
  value: i + 1
}))

// Follows the slider while dragging; the filter updates on release
const ageDraft = ref(null)
watch(
  () => [props.modelValue.ageMin, props.modelValue.ageMax],
  ([ageMin, ageMax]) => {
    ageDraft.value = {
      min: ageMin ?? AGE_LIMITS[0],
      max: ageMax ?? AGE_LIMITS[1]
    }
  },
  { immediate: true }
)

const ageLabel = computed(() => {
  const { ageMin, ageMax } = props.modelValue
  if (ageMin == null && ageMax == null) return 'Any'
  const min = ageMin ?? AGE_LIMITS[0]
  if (ageMax == null) return `${min}+`
  return min === ageMax ? `${min}` : `${min}–${ageMax}`
})

// The ends of the slider mean "no limit", so 30 also covers older students
function onAgeChange({ min, max }) {
  update({
    ageMin: min === AGE_LIMITS[0] ? null : min,
    ageMax: max === AGE_LIMITS[1] ? null : max
  })
}

// ---- Home address ----
const regionOptions = ref([])
const loadingRegions = ref(true)
const loadingDivisions = ref(false)
const loadingCities = ref(false)

// `all` holds every option; `filtered` what matches the typed text
const divisionOptions = reactive({ all: [], filtered: [] })
const cityOptions = reactive({ all: [], filtered: [] })

function setOptions(target, options) {
  target.all = options
  target.filtered = options
}

function filterOptions(target, value, done) {
  const query = value.trim().toLowerCase()
  done(() => {
    target.filtered = query
      ? target.all.filter(option => option.label.toLowerCase().includes(query))
      : target.all
  })
}

getRegions()
  .then(regions => {
    regionOptions.value = regions
      .map(region => ({ label: region.name, value: region.code }))
      .sort((a, b) => a.label.localeCompare(b.label))
  })
  .finally(() => {
    loadingRegions.value = false
  })

// Region children, kept to know which ones have cities under them
const divisions = ref([])

watch(
  () => props.modelValue.region,
  async regionCode => {
    divisions.value = []
    setOptions(divisionOptions, [])
    if (!regionCode) return
    loadingDivisions.value = true
    try {
      const children = await getRegionChildren(regionCode)
      if (props.modelValue.region !== regionCode) return
      divisions.value = children
      setOptions(
        divisionOptions,
        children.map(child => ({ label: child.name, value: child.code }))
      )
    } finally {
      loadingDivisions.value = false
    }
  },
  { immediate: true }
)

watch(
  () => [props.modelValue.region, props.modelValue.division, divisions.value],
  async ([regionCode, divisionCode]) => {
    setOptions(cityOptions, [])
    const division = divisions.value.find(d => d.code === divisionCode)
    if (!division?.hasSubdivisions) return
    loadingCities.value = true
    try {
      const cities = await getProvinceChildren(regionCode, divisionCode)
      if (props.modelValue.division !== divisionCode) return
      setOptions(
        cityOptions,
        cities.map(city => ({ label: city.name, value: city.code }))
      )
    } finally {
      loadingCities.value = false
    }
  },
  { immediate: true }
)
</script>

<style scoped>
.filter-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* Summary reports: "college or home address, one at a time" */
.filter-form__hint {
  font-size: 0.8rem;
  color: var(--text-faint);
}

.filter-form__group-label {
  margin-bottom: 6px;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-faint);
}

.filter-form__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 10px;
}

.filter-form__age {
  padding: 0 10px;
}

.filter-form__age-label {
  display: flex;
  justify-content: space-between;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.filter-form__age-value {
  font-weight: 600;
  color: var(--text-strong);
}
</style>

<!-- Not scoped: the dropdown list is teleported out of this component -->
<style>
.filter-form__menu {
  max-height: min(var(--filter-menu-max-height), 65vh) !important;
}
</style>
