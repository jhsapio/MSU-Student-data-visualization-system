<template>
  <span>{{ format(shown) }}</span>
</template>

<script setup>
// A number that counts to its value: up from 0 when it first appears, and
// from the old value whenever it changes (e.g. another term is picked).
// With "reduce motion" on, it just shows the value.
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  value: { type: Number, default: 0 },
  // Milliseconds the count takes
  duration: { type: Number, default: 700 },
  // Gets the number mid-count (with decimals), e.g. n => n.toFixed(1) + '%'
  format: {
    type: Function,
    default: n => Math.round(n).toLocaleString('en-US')
  },
  // Holds the count at 0 until true, e.g. until the number's card is seen
  start: { type: Boolean, default: true }
})

const shown = ref(0)
let frame = 0

const reducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

function countTo(target) {
  cancelAnimationFrame(frame)
  const from = shown.value
  if (from === target || reducedMotion()) {
    shown.value = target
    return
  }
  const start = performance.now()
  const step = now => {
    const progress = Math.min(1, (now - start) / props.duration)
    // Fast at first, easing into the final value
    const eased = 1 - Math.pow(1 - progress, 3)
    shown.value = from + (target - from) * eased
    if (progress < 1) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}

onMounted(() => {
  if (props.start) countTo(props.value)
})
watch(
  () => [props.value, props.start],
  ([value, start]) => {
    if (start) countTo(value)
  }
)
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>
