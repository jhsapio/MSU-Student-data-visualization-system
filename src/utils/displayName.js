// The name shown for a user everywhere (the header, activity logs): the
// saved displayName (written when the profile is edited, e.g. "John Hero S.
// Sapio"), or else the first, middle, and last names. Empty if there's none.
export const profileDisplayName = (profile = {}) =>
  profile.displayName ||
  [profile.firstName, profile.middleName, profile.lastName]
    .filter(Boolean)
    .join(' ')
    .trim()
