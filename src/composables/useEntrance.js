// A chart page's entrance, played once when the page opens:
// - `entering` is true while its cards rise in one after another (bind it to
//   the `cards-entering` class on the page, see src/css/app.scss); each
//   card (see ENTERING_CARDS) gets its turn through the --enter-delay CSS
//   variable
// - `grown` is false for the first frames, so bars can start at 0 width and
//   grow to their value through their CSS width transition
// Both are skipped with "reduce motion" on (the CSS turns the motion off).
import { onBeforeUnmount, onMounted, ref } from 'vue'

// The cards that rise in: the dashboards' cards, and any other card given
// the `enter-card` class
const ENTERING_CARDS = '.dash-card, .enter-card'
// Milliseconds between one card and the next
const STAGGER = 60
// Cards after this many come in together, so a long page doesn't lag behind
const MAX_STAGGERED = 8
// Long enough for the last card and the bars to finish
const ENTRANCE_TIME = 1500

// `page` is a template ref to the page's root component (q-page)
export function useEntrance(page) {
  const entering = ref(true)
  const grown = ref(false)
  let timer

  onMounted(() => {
    const cards = page.value?.$el?.querySelectorAll(ENTERING_CARDS) ?? []
    cards.forEach((card, index) => {
      card.style.setProperty(
        '--enter-delay',
        `${Math.min(index, MAX_STAGGERED) * STAGGER}ms`
      )
    })
    // Two frames: the bars must be painted at 0 before they can grow
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        grown.value = true
      })
    )
    // Dropping the class afterwards keeps the entrance from replaying when
    // another animation on a card (the search highlight) ends
    timer = setTimeout(() => {
      entering.value = false
    }, ENTRANCE_TIME)
  })

  onBeforeUnmount(() => clearTimeout(timer))

  return { entering, grown }
}
