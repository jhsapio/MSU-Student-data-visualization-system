<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg upload-page">
    <!-- HEADER -->
    <div class="row items-center q-gutter-sm q-mb-xs">
      <q-icon name="upload_file" size="32px" class="text-maroon" />
      <h1 class="text-h4 text-weight-bold q-my-none text-grey-9">
        Upload Data
      </h1>
    </div>
    <div class="text-subtitle1 text-grey-7 q-mb-md">
      Import student records from an Excel or CSV file. Check the data before
      it's saved.
    </div>

    <!-- UI only for now: nothing below reads files or writes to Firestore -->
    <q-banner dense rounded class="bg-amber-1 text-brown-9 q-mb-md">
      <template #avatar>
        <q-icon name="construction" color="amber-9" />
      </template>
      Preview only. Files aren't read or saved yet, and the numbers below are
      examples.
    </q-banner>

    <q-card class="shadow-1 report-card border-radius-12 q-mb-md">
      <q-stepper
        v-model="step"
        flat
        animated
        header-nav
        active-color="maroon"
        done-color="maroon"
        inactive-color="grey-6"
        class="upload-stepper"
      >
        <!-- 1. CHOOSE FILE -->
        <q-step
          :name="1"
          title="Choose file"
          icon="description"
          :done="step > 1"
        >
          <div
            class="drop-zone column items-center text-center"
            :class="{ 'drop-zone--active': dragging }"
            @dragover.prevent="dragging = true"
            @dragleave.prevent="dragging = false"
            @drop.prevent="onDrop"
          >
            <q-icon name="cloud_upload" size="48px" class="text-maroon" />
            <div class="text-subtitle1 text-weight-medium text-grey-9 q-mt-sm">
              Drag your Excel or CSV file here
            </div>
            <div class="text-caption text-grey-7 q-mb-md">
              .xlsx, .xls, or .csv
            </div>
            <q-file
              v-model="file"
              outlined
              dense
              bg-color="white"
              accept=".xlsx,.xls,.csv"
              label="Browse for a file"
              class="file-input"
            >
              <template #prepend>
                <q-icon name="attach_file" />
              </template>
            </q-file>
          </div>

          <div class="row items-center justify-between q-mt-md q-gutter-sm">
            <q-btn
              flat
              no-caps
              color="maroon"
              icon="download"
              label="Download sample file"
              @click="comingSoon"
            />
            <div class="text-caption text-grey-7">
              The file needs one row per student per semester. See the Student
              Data Request for the columns.
            </div>
          </div>

          <q-stepper-navigation class="row justify-end">
            <q-btn
              unelevated
              no-caps
              color="maroon"
              label="Continue"
              icon-right="arrow_forward"
              :disable="!file"
              @click="step = 2"
            />
          </q-stepper-navigation>
        </q-step>

        <!-- 2. MATCH COLUMNS -->
        <q-step
          :name="2"
          title="Match columns"
          icon="compare_arrows"
          :done="step > 2"
        >
          <div class="text-grey-6 q-pa-lg text-center">Coming soon</div>
        </q-step>

        <!-- 3. REVIEW -->
        <q-step :name="3" title="Review" icon="fact_check" :done="step > 3">
          <div class="text-grey-6 q-pa-lg text-center">Coming soon</div>
        </q-step>

        <!-- 4. UPLOAD -->
        <q-step :name="4" title="Upload" icon="cloud_done">
          <div class="text-grey-6 q-pa-lg text-center">Coming soon</div>
        </q-step>
      </q-stepper>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useQuasar } from 'quasar'

const $q = useQuasar()

// ---- Step state ----
const step = ref(1)
const file = ref(null)
const dragging = ref(false)

function onDrop(event) {
  dragging.value = false
  const dropped = event.dataTransfer?.files?.[0]
  if (dropped) file.value = dropped
}

function comingSoon() {
  $q.notify({ message: 'Coming soon', color: 'grey-8', icon: 'construction' })
}
</script>

<style scoped>
.border-radius-12 {
  border-radius: 12px;
}

.report-card {
  background: #ffffff;
  border: 1px solid #eaedf3;
}

.upload-stepper {
  border-radius: 12px;
}

.drop-zone {
  padding: 32px 16px;
  border: 2px dashed #d6c4c4;
  border-radius: 12px;
  background: #fcfafa;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;
}

.drop-zone--active {
  border-color: var(--msu-maroon);
  background: #faf0f0;
}

.file-input {
  width: 100%;
  max-width: 360px;
}
</style>
