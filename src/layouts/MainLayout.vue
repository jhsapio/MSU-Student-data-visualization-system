<template>
  <q-layout view="lHh Lpr lFf">
    <Header @toggle-sidebar="toggleDrawer" />

    <Sidebar v-model="drawer" :mini="mini" :mobile="$q.screen.lt.md" />

    <!-- page-motion: each page fades up as it opens (src/css/app.scss) -->
    <q-page-container class="page-motion">
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref } from 'vue'
import { useQuasar } from 'quasar'
import Header from '../components/Layout/Header.vue'
import Sidebar from '../components/Layout/Sidebar.vue'

const $q = useQuasar()
const drawer = ref(true)
const mini = ref(false)

function toggleDrawer() {
  if ($q.screen.lt.md) {
    drawer.value = !drawer.value
    mini.value = false
  } else {
    mini.value = !mini.value
    drawer.value = true
  }
}
</script>
