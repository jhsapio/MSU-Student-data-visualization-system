// Initials for user avatars: first and last name.
// "John Hero Sabalo Sapio" → "JS", "Maria Santos" → "MS".
export function initialsOf(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (!parts.length) return '?'

  const letters =
    parts.length > 1 ? [parts[0][0], parts.at(-1)[0]] : [parts[0][0]]

  return letters.join('').toUpperCase()
}
