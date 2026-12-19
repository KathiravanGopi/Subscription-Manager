import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { brandColor, initialsOf } from '../lib/subscriptions'

/** Lightweight CSS gradient/blob backdrop (replaces the old three.js scene). */
export function Background() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ink-950">
      <div className="absolute -top-40 left-1/2 h-[34rem] w-[54rem] -translate-x-1/2 rounded-full bg-brand/25 blur-[120px] animate-drift" />
      <div className="absolute right-[-10%] top-1/3 h-96 w-96 rounded-full bg-fuchsia-500/15 blur-[110px]" />
      <div className="absolute bottom-[-20%] left-[-8%] h-96 w-96 rounded-full bg-indigo-500/15 blur-[110px]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_0%,rgba(7,7,20,0.65)_100%)]" />
    </div>
  )
}

export function Logo({ size = 36, withText = true, to = '/' }) {
  const mark = (
    <span
      className="grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand via-purple-600 to-fuchsia-400 shadow-glow"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
        <path d="M19.5 9.5A8 8 0 1 0 20 14" />
        <path d="M20.5 4.5v5h-5" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="1.8" fill="#fff" stroke="none" />
      </svg>
    </span>
  )
  const content = (
    <>
      {mark}
      {withText && (
        <span className="text-left leading-tight">
          <span className="block text-base font-bold tracking-tight text-white">
            Subscription<span className="gradient-text"> Manager</span>
          </span>
        </span>
      )}
    </>
  )
  if (!to) return <span className="inline-flex items-center gap-2.5">{content}</span>
  return (
    <Link to={to} className="inline-flex items-center gap-2.5" aria-label="Subscription Manager home">
      {content}
    </Link>
  )
}

/** Coloured initials tile for a subscription / service. */
export function BrandAvatar({ sub, name, color, size = 48, className = '' }) {
  const label = name || sub?.name || '?'
  const bg = color || brandColor(sub || { name: label })
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 select-none place-items-center rounded-2xl font-bold text-white shadow-inner ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(12, size * 0.36),
        background: `linear-gradient(135deg, ${bg}, ${bg}b3)`,
      }}
    >
      {initialsOf(label)}
    </span>
  )
}

/** User initials avatar. */
export function Avatar({ name = 'User', size = 40 }) {
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 select-none place-items-center rounded-full bg-gradient-to-br from-brand to-fuchsia-500 font-semibold text-white ring-2 ring-white/20"
      style={{ width: size, height: size, fontSize: Math.max(12, size * 0.38) }}
    >
      {initialsOf(name)}
    </span>
  )
}

export function Badge({ children, classes = 'bg-white/10 text-slate-200 ring-white/20' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${classes}`}>
      {children}
    </span>
  )
}

export function StatCard({ icon: Icon, label, value, sub, accent = 'text-brand-lilac bg-brand/15' }) {
  return (
    <div className="glass glass-hover p-4 sm:p-5">
      <div className="flex items-center gap-3">
        {Icon && (
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${accent}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      </div>
      <p className="mt-3 truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">{value}</p>
      {sub && <p className="mt-1 text-sm text-slate-400">{sub}</p>}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="glass flex flex-col items-center px-6 py-14 text-center">
      {Icon && (
        <span className="mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-brand/15 text-brand-lilac">
          <Icon className="h-8 w-8" aria-hidden="true" />
        </span>
      )}
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      {message && <p className="mt-2 max-w-sm text-sm text-slate-400">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`skeleton rounded-2xl ${className}`} />
}

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 0-10-10v4a6 6 0 0 1 6 6h4z" fill="currentColor" />
    </svg>
  )
}

/**
 * Accessible modal: bottom sheet on mobile, centred dialog on desktop.
 * Closes on backdrop click / Escape, locks body scroll while open.
 */
export function Modal({ open, onClose, title, children, wide = false }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[9000] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm"
      />
      <div
        className={`glass relative max-h-[92dvh] w-full overflow-y-auto rounded-b-none bg-ink-900/95 p-5 pb-safe animate-fade-up sm:rounded-3xl sm:p-6 ${
          wide ? 'sm:max-w-2xl' : 'sm:max-w-md'
        }`}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[0.06] text-slate-300 transition hover:bg-white/10"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  loading = false,
}) {
  return (
    <Modal open={open} onClose={loading ? undefined : onClose} title={title}>
      <p className="text-sm leading-relaxed text-slate-300">{message}</p>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} disabled={loading} className="btn-ghost">
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={danger ? 'btn-danger' : 'btn-primary'}
        >
          {loading && <Spinner className="h-4 w-4" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
