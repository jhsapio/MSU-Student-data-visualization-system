<template>
  <div ref="el">
    <slot :seen="seen" />
  </div>
</template>

<script setup>
// Wraps content that should hold its motion until it's scrolled into view,
// for lists where each item needs its own `seen` (see useInView):
//   <InView v-slot="{ seen }"> ... :grown="seen" ... </InView>
import { ref } from 'vue'
import { useInView } from '../composables/useInView'

const el = ref(null)
const seen = useInView(el)
</script>
