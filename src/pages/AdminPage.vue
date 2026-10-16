<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h4 text-weight-bold">System Administration</div>
        <div class="text-grey-7"
          >Manage users, roles, and account requests.</div
        >
      </div>
      <q-btn color="primary" icon="arrow_back" label="Back" @click="goBack" />
    </div>

    <AdminOverview />
  </q-page>
</template>

<script setup>
import { useRouter } from 'vue-router'
import AdminOverview from '../components/admin/AdminOverview.vue'

const router = useRouter()

function goBack() {
  router.push({ name: 'settings', query: { section: 'admin' } })
}
</script>
