// The webmail inbox for an email address, so the register dialog can offer
// an "Open Gmail" style button. MSU's msumain.edu.ph and s.msumain.edu.ph
// mail is on Google (their MX records point to Gmail).
const PROVIDERS = [
  {
    label: 'Gmail',
    domains: ['gmail.com', 'googlemail.com', 'msumain.edu.ph'],
    // authuser opens the inbox of this address when several are signed in
    url: email =>
      `https://mail.google.com/mail/u/?authuser=${encodeURIComponent(email)}`
  },
  {
    label: 'Yahoo Mail',
    domains: ['yahoo.com', 'yahoo.com.ph', 'ymail.com', 'rocketmail.com'],
    url: () => 'https://mail.yahoo.com/'
  },
  {
    label: 'Outlook',
    domains: ['outlook.com', 'hotmail.com', 'live.com', 'msn.com'],
    url: () => 'https://outlook.live.com/mail/'
  }
]

// { label, url } for a known provider, or null (then no button is shown)
export function mailboxFor(email) {
  const address = String(email || '')
    .trim()
    .toLowerCase()
  const domain = address.split('@')[1] || ''
  const provider = PROVIDERS.find(({ domains }) =>
    domains.some(known => domain === known || domain.endsWith(`.${known}`))
  )
  return provider ? { label: provider.label, url: provider.url(address) } : null
}
