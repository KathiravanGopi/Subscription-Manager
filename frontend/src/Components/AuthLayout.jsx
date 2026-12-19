import { forwardRef, useState } from 'react'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline'
import { Background, BrandAvatar, Logo } from './ui'
import { formatMoney } from '../lib/subscriptions'

const HIGHLIGHTS = [
  { name: 'Netflix', color: '#e50914', price: 499, note: 'Renews in 3 days' },
  { name: 'Spotify', color: '#1db954', price: 119, note: 'Renews in 9 days' },
  { name: 'YouTube Premium', color: '#ff0000', price: 149, note: 'Renews in 21 days' },
]

/** Split auth layout: brand panel on desktop, centred card on mobile. */
export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="relative min-h-dvh">
      <Background />
      <div className="mx-auto grid min-h-dvh max-w-6xl lg:grid-cols-2">
        <section className="relative hidden flex-col justify-between p-12 lg:flex" aria-hidden="true">
          <Logo />
          <div>
            <h2 className="max-w-md text-4xl font-bold leading-tight tracking-tight text-white">
              Every subscription. <span className="gradient-text">One calm dashboard.</span>
            </h2>
            <p className="mt-4 max-w-md text-slate-400">
              See your true monthly spend, upcoming renewals and free-trial deadlines —
              before they hit your account.
            </p>
            <div className="glass mt-8 max-w-md space-y-3 p-5">
              {HIGHLIGHTS.map((s) => (
                <div key={s.name} className="flex items-center gap-3">
                  <BrandAvatar name={s.name} color={s.color} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{s.name}</p>
                    <p className="text-xs text-slate-400">{s.note}</p>
                  </div>
                  <p className="text-sm font-semibold text-slate-100">
                    {formatMoney(s.price)}
                    <span className="text-xs font-normal text-slate-500">/mo</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
          <p className="text-sm text-slate-500">Free to use · No card required</p>
        </section>

        <section className="flex flex-col justify-center px-4 py-10 pt-safe pb-safe sm:px-6 lg:py-12">
          <div className="mx-auto w-full max-w-md animate-fade-up">
            <div className="mb-8 flex justify-center lg:hidden">
              <Logo size={40} />
            </div>
            <div className="glass p-6 sm:p-8">
              <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
              {subtitle && <p className="mt-1.5 text-sm text-slate-400">{subtitle}</p>}
              <div className="mt-6">{children}</div>
            </div>
            {footer && <div className="mt-6 text-center text-sm text-slate-400">{footer}</div>}
          </div>
        </section>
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
        <input
          id={id}
          type={show ? 'text' : 'password'}
          className="input pr-12"
          ref={ref}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-400 transition hover:text-slate-200"
        >
          {show ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
        </button>
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  )
})

export function AuthError({ message }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
      {message}
    </p>
  )
}
