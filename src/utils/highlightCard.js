// Scrolls a dashboard card (by element id) into view and briefly outlines
// it — see `.dash-card--highlight` in src/css/app.scss.
export function highlightCard(id, block = 'center') {
  const card = document.getElementById(id)
  if (!card) return
  card.scrollIntoView({ behavior: 'smooth', block })
  card.classList.remove('dash-card--highlight')
  // Restart the highlight animation if the same card is picked twice
  void card.offsetWidth
  card.classList.add('dash-card--highlight')
  card.addEventListener(
    'animationend',
    () => card.classList.remove('dash-card--highlight'),
    { once: true }
  )
}
