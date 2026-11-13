// Whether an element has come into view yet: false until at least a fifth
// of it is on screen, then true for good (it doesn't go back when scrolled
// away, so an animation it starts plays once). Cards further down a chart
// page use it to hold their motion until they're seen; the card itself is
// always shown. True right away with "reduce motion" on (nothing waits) or
// where the browser can't tell.
import { onBeforeUnmount, onMounted, ref } from 'vue'

// `target` is a template ref to an element or a component (e.g. q-card)
export function useInView(target) {
  const seen = ref(false)
  let observer

  onMounted(() => {
    const element = target.value?.$el ?? target.value
    const reducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (!element || reducedMotion || !('IntersectionObserver' in window)) {
      seen.value = true
      return
    }
    observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          seen.value = true
          observer.disconnect()
        }
      },
      { threshold: 0.2 }
    )
    observer.observe(element)
  })

  onBeforeUnmount(() => observer?.disconnect())

  return seen
}
