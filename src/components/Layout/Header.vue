<template>
  <q-header elevated class="bg-white text-dark">
    <q-toolbar>
      <q-btn flat dense round icon="menu" @click="$emit('toggle-sidebar')" />

      <q-toolbar-title>
        <div class="text-weight-bold"> Student Data Visualization System </div>

        <div class="text-caption text-grey"> Mindanao State University </div>
      </q-toolbar-title>
    </q-toolbar>
  </q-header>
</template>

<script setup>
defineEmits(['toggle-sidebar'])
</script>

<style scoped>
.q-header {
  border-bottom: 1px solid #eee;
}
</style>
