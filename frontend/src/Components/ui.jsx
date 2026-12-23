import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { MoonIcon, SunIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { useTheme } from '../lib/theme'
import { brandColor, initialsOf } from '../lib/subscriptions'

/** Plain page backdrop — kept as a component so callers don't change. */
export function Background() {
  return <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-neutral-50 dark:bg-neutral-950" />
}

export function Logo({ size = 32, withText = true, to = '/', textClassName = '' }) {
  const mark = (
    <span className="grid shrink-0 place-items-center rounded-[10px] bg-accent-700" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
        <path d="M19.5 9.5A8 8 0 1 0 20 14" /><path d="M20.5 4.5v5h-5" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="1.8" fill="#fff" stroke="none" />
      </svg>
    </span>
  )
  const content = (<>{mark}{withText && <span className={`whitespace-nowrap text-base font-semibold tracking-tight text-neutral-900 dark:text-neutral-50 ${textClassName}`}>Subscription Manager</span>}</>)
  if (!to) return <span className="inline-flex shrink-0 items-center gap-2.5">{content}</span>
  return <Link to={to} className="inline-flex shrink-0 items-center gap-2.5" aria-label="Subscription Manager home">{content}</Link>
}

/** Solid muted initials tile for a subscription / service. */
export function BrandAvatar({ sub, name, color, size = 40, className = '' }) {
  const label = name || sub?.name || '?'
  const bg = color || brandColor(sub || { name: label })
  return (
    <span aria-hidden="true" className={`grid shrink-0 select-none place-items-center rounded-lg font-semibold text-white ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(12, size * 0.36), background: bg }}>
      {initialsOf(label)}
    </span>
  )
}

export function Avatar({ name = 'User', size = 36 }) {
  return (
    <span aria-hidden="true" className="grid shrink-0 select-none place-items-center rounded-full bg-neutral-200 dark:bg-neutral-700 font-semibold text-neutral-700 dark:text-neutral-300"
      style={{ width: size, height: size, fontSize: Math.max(12, size * 0.38) }}>
      {initialsOf(name)}
    </span>
  )
}

export function Badge({ children, classes = 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 ring-neutral-200 dark:ring-neutral-700' }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${classes}`}>{children}</span>
}

export function StatCard({ label, value, sub }) {
  return (
    <div className="card p-4 sm:p-5">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">{label}</p>
      <p className="money mt-1 truncate text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">{value}</p>
      {sub && <p className="mt-1 truncate text-sm text-neutral-500 dark:text-neutral-400">{sub}</p>}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="flex flex-col items-center rounded-[14px] border border-dashed rule px-6 py-14 text-center">
      {Icon && <span className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400"><Icon className="h-6 w-6" aria-hidden="true" /></span>}
      <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-50">{title}</h2>
      {message && <p className="mt-2 max-w-sm text-sm text-neutral-600 dark:text-neutral-400">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`skeleton rounded-lg ${className}`} />
}

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 0-10-10v4a6 6 0 0 1 6 6h4z" fill="currentColor" />
    </svg>
  )
}

export function Modal({ open, onClose, title, children, wide = false }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[9000] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close dialog" onClick={onClose} className="absolute inset-0 bg-neutral-900/50" />
      <div className={`relative max-h-[92svh] w-full overflow-y-auto rounded-t-[18px] bg-white dark:bg-[#131916] p-5 pb-safe shadow-pop sm:rounded-[18px] sm:p-6 ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'}`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-display text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-neutral-600 dark:text-neutral-400 transition hover:bg-neutral-100 dark:hover:bg-neutral-800">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger = false, loading = false }) {
  return (
    <Modal open={open} onClose={loading ? undefined : onClose} title={title}>
      <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">{message}</p>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} disabled={loading} className="btn-ghost">Cancel</button>
        <button type="button" onClick={onConfirm} disabled={loading} className={danger ? 'btn-danger' : 'btn-primary'}>
          {loading && <Spinner className="h-4 w-4" />}{confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

/** Light/dark toggle. Persists choice; initial value follows the system. */
export function ThemeToggle({ className = '' }) {
  const { resolved, toggle } = useTheme()
  const dark = resolved === 'dark'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={dark}
      title={dark ? 'Light mode' : 'Dark mode'}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50 ${className}`}
    >
      {dark ? <SunIcon className="h-5 w-5" aria-hidden="true" /> : <MoonIcon className="h-5 w-5" aria-hidden="true" />}
    </button>
  )
}
