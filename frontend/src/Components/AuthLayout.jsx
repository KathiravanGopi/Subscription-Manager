import { forwardRef, useState } from 'react'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline'
import { ThemeToggle } from './ui'

export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-svh grid-rows-[auto_1fr] lg:grid-rows-none lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Brand panel — the statement identity, quiet on mobile. */}
      <aside className="statement !rounded-none px-6 pb-5 pt-safe lg:pb-12 lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-12">
        <div className="flex items-center justify-between pt-5 lg:pt-0">
          <span className="inline-flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-white/12" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
                <path d="M19.5 9.5A8 8 0 1 0 20 14" /><path d="M20.5 4.5v5h-5" strokeLinejoin="round" />
                <circle cx="12" cy="12" r="1.8" fill="#fff" stroke="none" />
              </svg>
            </span>
            <span className="text-base font-semibold tracking-tight">Subscription Manager</span>
          </span>
          <span className="lg:hidden"><ThemeToggle className="!text-emerald-50 hover:!bg-white/10" /></span>
        </div>
        <div className="mt-10 hidden lg:block">
          <p className="font-display text-4xl font-semibold leading-tight">Every subscription you pay for, on one statement.</p>
          <p className="mt-4 max-w-sm leading-relaxed text-emerald-100/85">
            Monthly and yearly totals, upcoming renewals, and trial endings — before they charge you.
          </p>
        </div>
        <p className="hidden text-sm text-emerald-100/70 lg:block">Free to use. No card required.</p>
      </aside>
      <main className="relative flex flex-col px-4 pb-safe sm:px-6">
        <span className="absolute right-4 top-4 hidden lg:block"><ThemeToggle /></span>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">{title}</h1>
          {subtitle && <p className="mt-2 text-[15px] text-neutral-600 dark:text-neutral-400">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-7 border-t rule pt-5 text-sm text-neutral-600 dark:text-neutral-400">{footer}</div>}
        </div>
      </main>
    </div>
  )
}

export const PasswordField = forwardRef(function PasswordField({ label, error, id, ...props }, ref) {
  const [show, setShow] = useState(false)
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} className="input pr-12" ref={ref} {...props} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center text-neutral-500 dark:text-neutral-400 transition hover:text-neutral-900 dark:hover:text-neutral-50">
          {show ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
        </button>
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  )
})

export function AuthError({ message }) {
  if (!message) return null
  return <p role="alert" className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-700 dark:text-red-300">{message}</p>
}
