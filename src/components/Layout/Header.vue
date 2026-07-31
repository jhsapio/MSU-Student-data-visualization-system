<template>
  <q-header elevated class="bg-white text-dark">
    <q-toolbar>
      <q-btn flat dense round icon="menu" @click="$emit('toggle-sidebar')" />

      <q-toolbar-title>
        <div class="text-weight-bold"> Student Data Visualization System </div>

        <div class="text-caption text-grey"> Mindanao State University </div>
      </q-toolbar-title>

      <q-space />

      <q-btn flat round dense icon="notifications" />

      <q-btn flat round>
        <q-avatar color="primary"> A </q-avatar>

        <q-menu>
          <q-list style="min-width: 200px">
            <q-item>
              <q-item-section> Administrator </q-item-section>
            </q-item>

            <q-separator />

            <q-item clickable>
              <q-item-section> Profile </q-item-section>
            </q-item>

            <q-item clickable>
              <q-item-section> Settings </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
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
