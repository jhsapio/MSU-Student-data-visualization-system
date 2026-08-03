<template>
  <q-layout view="lHh Lpr lFf">
    <Header @toggle-sidebar="toggleDrawer" />

    <Sidebar v-model="drawer" :mini="mini" />

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref } from 'vue'
import Header from '../components/Layout/Header.vue'
import Sidebar from '../components/Layout/Sidebar.vue'

const drawer = ref(true)
const mini = ref(false)

function toggleDrawer() {
  mini.value = !mini.value
}
</script>
