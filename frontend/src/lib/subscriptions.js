// Pure helpers for subscription maths, formatting and presets.
// No React, no network — safe to unit test / reuse anywhere.

export const CATEGORIES = [
  { value: 'Entertainment', label: 'Entertainment / OTT', color: '#e50914' },
  { value: 'OTT', label: 'OTT', color: '#e50914' },
  { value: 'Music', label: 'Music', color: '#1db954' },
  { value: 'Shopping', label: 'Shopping', color: '#f59e0b' },
  { value: 'Shopping Sites', label: 'Shopping Sites', color: '#f59e0b' },
  { value: 'Software', label: 'Software', color: '#475569' },
  { value: 'Cloud & Storage', label: 'Cloud & Storage', color: '#0ea5e9' },
  { value: 'Fitness', label: 'Fitness', color: '#22c55e' },
  { value: 'Food', label: 'Food', color: '#f97316' },
  { value: 'Utilities', label: 'Utilities', color: '#64748b' },
  { value: 'Education', label: 'Education', color: '#06b6d4' },
  { value: 'Finance', label: 'Finance', color: '#10b981' },
  { value: 'Clubs', label: 'Clubs', color: '#ec4899' },
  { value: 'Other', label: 'Other', color: '#737373' },
]

// Categories offered in forms (legacy OTT / Shopping Sites values stay valid
// for existing records but new entries use the expanded list).
export const FORM_CATEGORIES = CATEGORIES.filter(
  (c) => !['OTT', 'Shopping Sites'].includes(c.value),
)

export const categoryColor = (category) =>
  CATEGORIES.find((c) => c.value === category)?.color || '#737373'

export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP']
export const BILLING_CYCLES = ['Weekly', 'Monthly', 'Quarterly', 'Yearly', 'One-time']
export const STATUSES = ['active', 'trial', 'paused', 'cancelled']

export const STATUS_META = {
  active: { label: 'Active', classes: 'bg-accent-50 text-accent-800 ring-accent-200 dark:bg-accent-800/40 dark:text-accent-200 dark:ring-accent-800' },
  trial: { label: 'Trial', classes: 'bg-neutral-100 text-neutral-700 ring-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700' },
  paused: { label: 'Paused', classes: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-900' },
  cancelled: { label: 'Cancelled', classes: 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-950 dark:text-red-300 dark:ring-red-900' },
}

/** Effective status, deriving from legacy isActive / isTrial when needed. */
export function effectiveStatus(sub) {
  if (sub?.status && STATUSES.includes(sub.status)) return sub.status
  if (sub?.isTrial) return 'trial'
  if (sub?.isActive === false) return 'paused'
  return 'active'
}

export const isCountedInSpend = (sub) =>
  ['active', 'trial'].includes(effectiveStatus(sub))

const CYCLE_MONTHS = { Weekly: 7 / 30.4375, Monthly: 1, Quarterly: 3, Yearly: 12 }

export function monthlyEquivalent(sub) {
  if (sub?.billingCycle === 'One-time') return 0 // one-off bill, not recurring spend
  const price = Number(sub?.price) || 0
  const months = CYCLE_MONTHS[sub?.billingCycle] ?? 1
  return price / months
}

export const yearlyEquivalent = (sub) => monthlyEquivalent(sub) * 12

export function formatMoney(amount, currency = 'INR') {
  const value = Number(amount) || 0
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: CURRENCIES.includes(currency) ? currency : 'INR',
      maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
    }).format(value)
  } catch {
    return `${currency} ${value.toFixed(2)}`
  }
}

const startOfDay = (d) => {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

/** Whole days from today until `date` (negative = overdue). Null if invalid. */
export function daysUntil(date, from = new Date()) {
  if (!date) return null
  const target = new Date(date)
  if (Number.isNaN(target.getTime())) return null
  return Math.round((startOfDay(target) - startOfDay(from)) / 86400000)
}

export function addCycle(date, cycle) {
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return null
  if (cycle === 'Weekly') d.setDate(d.getDate() + 7)
  else if (cycle === 'Quarterly') d.setMonth(d.getMonth() + 3)
  else if (cycle === 'Yearly') d.setFullYear(d.getFullYear() + 1)
  else d.setMonth(d.getMonth() + 1)
  return d
}

/**
 * Next renewal date: the stored nextBillingDate, rolled forward by cycle
 * until it is today or later (so a stale date still shows the real renewal).
 * Returns { date, overdueDays } — overdueDays > 0 when the stored date has
 * passed and auto-renew is off / unknown-cycle, i.e. it needs attention.
 */
export function nextRenewal(sub, from = new Date()) {
  if (!sub?.nextBillingDate) return { date: null, overdueDays: 0 }
  const stored = new Date(sub.nextBillingDate)
  if (Number.isNaN(stored.getTime())) return { date: null, overdueDays: 0 }
  const diff = daysUntil(stored, from)
  if (diff >= 0) return { date: stored, overdueDays: 0 }
  if (sub.billingCycle === 'One-time' || sub.autoRenew === false || !isCountedInSpend(sub)) {
    return { date: stored, overdueDays: -diff }
  }
  let rolled = stored
  let guard = 0
  while (daysUntil(rolled, from) < 0 && guard < 600) {
    rolled = addCycle(rolled, sub.billingCycle)
    guard += 1
  }
  return { date: rolled, overdueDays: 0 }
}

export function formatDate(date) {
  if (!date) return '—'
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** yyyy-mm-dd for <input type="date">, in local time. */
export function toDateInput(date) {
  if (!date) return ''
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const initialsOf = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || '?'

// Popular services: tap-to-fill presets (name, category, brand colour).
export const SERVICE_PRESETS = [
  { name: 'Netflix', category: 'Entertainment', color: '#e50914' },
  { name: 'Amazon Prime', category: 'Shopping', color: '#00a8e1' },
  { name: 'Disney+ Hotstar', category: 'Entertainment', color: '#113ccf' },
  { name: 'JioCinema', category: 'Entertainment', color: '#d9008d' },
  { name: 'YouTube Premium', category: 'Entertainment', color: '#ff0000' },
  { name: 'Spotify', category: 'Music', color: '#1db954' },
  { name: 'Apple Music', category: 'Music', color: '#fa2d48' },
  { name: 'iCloud+', category: 'Cloud & Storage', color: '#3693f3' },
  { name: 'Google One', category: 'Cloud & Storage', color: '#4285f4' },
  { name: 'ChatGPT Plus', category: 'Software', color: '#10a37f' },
  { name: 'Zomato Gold', category: 'Food', color: '#e23744' },
  { name: 'Swiggy One', category: 'Food', color: '#fc8019' },
  { name: 'Cult.fit', category: 'Fitness', color: '#ff3278' },
  { name: 'LinkedIn Premium', category: 'Education', color: '#0a66c2' },
  { name: 'Microsoft 365', category: 'Software', color: '#d83b01' },
  { name: 'Adobe Creative Cloud', category: 'Software', color: '#ed1c24' },
]

export const presetFor = (name = '') =>
  SERVICE_PRESETS.find((p) => p.name.toLowerCase() === name.trim().toLowerCase())

export const brandColor = (sub) =>
  sub?.color || presetFor(sub?.name)?.color || categoryColor(sub?.category)

const csvCell = (v) => {
  const s = v === null || v === undefined ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function subscriptionsToCsv(subs) {
  const header = [
    'Name', 'Category', 'Price', 'Currency', 'Billing cycle',
    'Monthly equivalent', 'Status', 'Start date', 'Next billing date',
    'Trial ends', 'Payment method', 'Website', 'Notes',
  ]
  const rows = subs.map((s) => [
    s.name, s.category, s.price, s.currency || 'INR', s.billingCycle,
    monthlyEquivalent(s).toFixed(2), effectiveStatus(s),
    toDateInput(s.startDate), toDateInput(s.nextBillingDate),
    toDateInput(s.trialEndsAt), s.paymentMethod || '', s.website || '', s.notes || '',
  ])
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')
}

export function downloadCsv(subs, filename = 'subscriptions.csv') {
  const blob = new Blob([subscriptionsToCsv(subs)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
