import { forwardRef, useState } from 'react'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline'
import { Logo, ThemeToggle } from './ui'

export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div
      className="flex min-h-dvh flex-col bg-neutral-50 dark:bg-neutral-950 px-4 sm:px-6"
      style={{
        paddingTop: 'calc(3rem + env(safe-area-inset-top))',
        paddingBottom: 'calc(3rem + env(safe-area-inset-bottom))',
      }}
    >
      <div className="mx-auto w-full max-w-md">
        <div className="relative mb-8 flex items-center justify-center"><Logo size={36} /><ThemeToggle className="absolute right-0" /></div>
        <div className="card p-6 sm:p-8">
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center text-sm text-neutral-600 dark:text-neutral-400">{footer}</div>}
      </div>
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
