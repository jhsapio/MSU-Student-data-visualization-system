<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h4 text-weight-bold">Activity Logs</div>
        <div class="text-grey-7"
          >Recent activities performed in the system.</div
        >
      </div>
      <q-btn
        color="primary"
        icon="arrow_back"
        label="Back to Admin"
        @click="goBack"
      />
    </div>

    <q-card>
      <q-list bordered>
        <q-item v-for="(log, index) in logs" :key="index">
          <q-item-section avatar>
            <q-icon color="primary" name="history" />
          </q-item-section>
          <q-item-section>{{ log }}</q-item-section>
        </q-item>
      </q-list>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const logs = ref([
  'Super Admin created Faculty account',
  'Registrar password reset',
  'Policy Maker role updated',
  'Faculty account disabled'
])

function goBack() {
  router.push({ name: 'settings', query: { section: 'admin' } })
}
</script>
