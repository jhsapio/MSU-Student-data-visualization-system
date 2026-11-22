// The webmail inbox for an email address, so the register dialog can offer
// an "Open Gmail" style button. MSU's msumain.edu.ph and s.msumain.edu.ph
// mail is on Google (their MX records point to Gmail).
const PROVIDERS = [
  {
    label: 'Gmail',
    domains: ['gmail.com', 'googlemail.com', 'msumain.edu.ph'],
    // Google's account chooser opens Gmail as this address: it switches to
    // it when it's signed in, and asks to sign in to it when it isn't
    // (Gmail's own authuser link falls back to the default account instead).
    // A "+tag" alias (name+test@…) isn't an account of its own, so it's
    // dropped.
    url: email => {
      const account = email.replace(/\+[^@]*@/, '@')
      return `https://accounts.google.com/AccountChooser?Email=${encodeURIComponent(
        account
      )}&continue=${encodeURIComponent('https://mail.google.com/mail/')}`
    }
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
