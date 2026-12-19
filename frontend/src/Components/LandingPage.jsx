import { Link } from 'react-router-dom'
import { BrandAvatar, Logo } from './ui'
import { formatMoney } from '../lib/subscriptions'

const FEATURES = [
  { title: 'Monthly and yearly totals', text: 'Weekly, quarterly and yearly plans are converted to a monthly equivalent, so one number shows what subscriptions really cost you.' },
  { title: 'Upcoming renewals', text: 'See what renews in the next 7 days, what is overdue, and when a free trial is about to become a paid plan.' },
  { title: 'Search, filter, sort', text: 'Find any subscription by name or category, and pause or cancel the ones you no longer use.' },
  { title: 'Works like an app', text: 'Add it to your home screen and open it like any other app. Log in with your email or phone number.' },
]
const PREVIEW = [
  { name: 'Netflix', color: '#b20710', price: 499, note: 'Renews 23 Dec' },
  { name: 'Spotify', color: '#178a43', price: 119, note: 'Renews 29 Dec' },
  { name: 'iCloud+', color: '#2f7fc4', price: 75, note: 'Renews 3 Jan' },
  { name: 'ChatGPT Plus', color: '#0d8a6a', price: 1999, note: 'Trial ends 26 Dec' },
]

function Preview() {
  const monthly = PREVIEW.reduce((s, x) => s + x.price, 0)
  return (
    <div className="card mx-auto w-full max-w-md" aria-hidden="true">
      <div className="border-b border-neutral-200 px-5 py-4">
        <p className="text-sm text-neutral-600">Monthly spend</p>
        <p className="money mt-0.5 text-3xl font-semibold tracking-tight">{formatMoney(monthly)}</p>
        <p className="mt-1 text-sm text-neutral-500">4 active subscriptions</p>
      </div>
      <ul className="divide-y divide-neutral-100">
        {PREVIEW.map((s) => (
          <li key={s.name} className="flex items-center gap-3 px-5 py-3.5">
            <BrandAvatar name={s.name} color={s.color} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{s.name}</p>
              <p className="text-sm text-neutral-500">{s.note}</p>
            </div>
            <p className="money text-sm font-medium">{formatMoney(s.price)}<span className="font-normal text-neutral-500">/mo</span></p>
          </li>
        ))}
      </ul>
      <div className="border-t border-neutral-200 px-5 py-4">
        <div className="flex justify-between text-sm"><span className="text-neutral-600">Software</span><span className="money font-medium">{formatMoney(1999)}</span></div>
        <div className="mt-1.5 h-1.5 rounded-full bg-neutral-100"><div className="h-full w-[74%] rounded-full bg-accent-700" /></div>
        <div className="mt-3 flex justify-between text-sm"><span className="text-neutral-600">Entertainment</span><span className="money font-medium">{formatMoney(499)}</span></div>
        <div className="mt-1.5 h-1.5 rounded-full bg-neutral-100"><div className="h-full w-[19%] rounded-full bg-neutral-400" /></div>
      </div>
    </div>
  )
}

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white pt-safe">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2" aria-label="Main">
            <Link to="/login" className="btn-ghost min-h-[40px] border-0 px-3 py-2">Log in</Link>
            <Link to="/signup" className="btn-primary min-h-[40px] px-4 py-2">Sign up</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 sm:px-6">
        <section className="grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Keep track of every subscription you pay for.</h1>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-neutral-600">
              Add Netflix, Spotify, cloud storage and the rest. See your monthly and yearly
              total, and what renews next — before it charges you.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link to="/signup" className="btn-primary px-6 py-3 text-base">Create free account</Link>
              <Link to="/login" className="btn-ghost px-6 py-3 text-base">Log in</Link>
            </div>
            <p className="mt-4 text-sm text-neutral-500">Free to use. No card required.</p>
          </div>
          <Preview />
        </section>
        <section className="border-t border-neutral-200 py-12" aria-labelledby="features-heading">
          <h2 id="features-heading" className="text-xl font-semibold tracking-tight">What it does</h2>
          <div className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.title}>
                <h3 className="font-medium">{f.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-neutral-600">{f.text}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="border-t border-neutral-200 py-12">
          <h2 className="text-xl font-semibold tracking-tight">Getting started</h2>
          <ol className="mt-6 space-y-4">
            {['Create an account with your email or phone number.', 'Add your subscriptions — pick from popular services or add your own.', 'Check the dashboard to see totals and upcoming renewals.'].map((t, i) => (
              <li key={t} className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-neutral-900 text-xs font-semibold text-white">{i + 1}</span>
                <p className="text-neutral-700">{t}</p>
              </li>
            ))}
          </ol>
          <Link to="/signup" className="btn-primary mt-8 px-6 py-3">Create free account</Link>
        </section>
      </main>
      <footer className="border-t border-neutral-200 bg-white pb-safe">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-neutral-500 sm:flex-row sm:px-6">
          <Logo size={26} />
          <nav className="flex gap-6" aria-label="Footer">
            <Link to="/login" className="hover:text-neutral-900">Log in</Link>
            <Link to="/signup" className="hover:text-neutral-900">Sign up</Link>
            <Link to="/terms" className="hover:text-neutral-900">Terms</Link>
          </nav>
          <p>© {new Date().getFullYear()} Subscription Manager</p>
        </div>
      </footer>
    </div>
  )
}
