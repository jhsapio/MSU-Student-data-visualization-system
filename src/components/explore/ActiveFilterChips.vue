<template>
  <div v-if="chips.length" class="filter-chips">
    <q-chip
      v-for="chip in chips"
      :key="chip.key"
      :icon="chip.icon"
      :removable="chip.removable"
      dense
      class="filter-chip"
      :class="{ 'filter-chip--fixed': !chip.removable }"
      :title="chip.label"
      @remove="update(chip.clear)"
    >
      <span class="filter-chip__label">{{ chip.label }}</span>
    </q-chip>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import {
  colleges,
  getCollegeSlug,
  getDepartmentSlug,
  getProgramSlug
} from '../../data/collegeData'
import { TERMS, YEAR_LEVELS, scopedCollegeSlug } from '../../data/studentData'
import { getSearchIndex } from '../../data/psgc'

// One chip per active filter; removing a chip clears that filter (and any
// filters that depend on it, e.g. removing the college clears the program).
// The term always has a value, so its chip can't be removed, and neither
// can a Faculty user's college.
const props = defineProps({
  modelValue: { type: Object, required: true }
})
const emit = defineEmits(['update:modelValue'])

const update = patch =>
  emit('update:modelValue', { ...props.modelValue, ...patch })

// Place names come from the PSGC index; only loaded once a place is chosen
const placeNames = ref(new Map())
watch(
  () => [props.modelValue.region, props.modelValue.division],
  async ([region, division]) => {
    if (!region && !division) return
    const index = await getSearchIndex()
    placeNames.value = new Map(index.map(entry => [entry.code, entry.name]))
  },
  { immediate: true }
)

const chips = computed(() => {
  const f = props.modelValue
  const chips = []
  const add = (key, icon, label, clear) =>
    chips.push({ key, icon, label, clear, removable: Boolean(clear) })

  const term = TERMS.find(item => item.key === (f.term ?? TERMS[0]?.key))
  if (term) add('term', 'event', term.label, null)

  const college = colleges.find(item => getCollegeSlug(item) === f.college)
  const department = college?.departments.find(
    item => getDepartmentSlug(item) === f.department
  )
  const program = department?.programs.find(
    item => getProgramSlug(item) === f.program
  )
  // Faculty's own college can't be removed (see scopedCollege())
  if (college) {
    add(
      'college',
      'account_balance',
      college.label,
      scopedCollegeSlug() === null
        ? { college: null, department: null, program: null }
        : null
    )
  }
  if (department) {
    add('department', 'domain', department.label, {
      department: null,
      program: null
    })
  }
  if (program) add('program', 'school', program.label, { program: null })

  if (f.sex) add('sex', 'wc', f.sex, { sex: null })
  if (f.yearLevel) {
    add('yearLevel', 'stairs', YEAR_LEVELS[f.yearLevel - 1], {
      yearLevel: null
    })
  }

  if (f.ageMin != null || f.ageMax != null) {
    let label
    if (f.ageMin != null && f.ageMax != null) {
      label =
        f.ageMin === f.ageMax
          ? `Age ${f.ageMin}`
          : `Age ${f.ageMin}–${f.ageMax}`
    } else if (f.ageMin != null) label = `Age ${f.ageMin}+`
    else label = `Age ≤ ${f.ageMax}`
    add('age', 'cake', label, { ageMin: null, ageMax: null })
  }

  const placeName = code => placeNames.value.get(code) ?? '…'
  if (f.region) {
    add('region', 'public', placeName(f.region), {
      region: null,
      division: null,
      city: null
    })
  }
  if (f.division) {
    add('division', 'map', placeName(f.division), {
      division: null,
      city: null
    })
  }
  if (f.city) add('city', 'location_city', placeName(f.city), { city: null })

  return chips
})
</script>

<style scoped>
.filter-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.filter-chip {
  max-width: 100%;
  margin: 0;
  border: 1px solid rgba(128, 0, 0, 0.18);
  background: #fbf3f3;
  color: var(--msu-maroon);
}

.filter-chip--fixed {
  border-color: var(--border-subtle);
  background: #f5f6f8;
  color: var(--text-body);
}

.filter-chip__label {
  overflow: hidden;
  max-width: 260px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
