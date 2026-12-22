import { Link } from 'react-router-dom'
import { BrandAvatar, Logo, ThemeToggle } from './ui'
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

/* The product, shown the way the dashboard shows it: a statement panel
   with the monthly total, then plain ruled rows. */
function Preview() {
  const monthly = PREVIEW.reduce((s, x) => s + x.price, 0)
  return (
    <div className="rise mx-auto w-full max-w-md" aria-hidden="true">
      <div className="statement px-6 py-6">
        <p className="text-sm text-emerald-100/80">Monthly spend</p>
        <p className="display-num mt-1 text-5xl font-semibold leading-none">{formatMoney(monthly)}</p>
        <p className="money mt-2.5 text-sm text-emerald-100/80">{formatMoney(monthly * 12)} a year if nothing changes</p>
        <dl className="mt-5 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-4">
          <div><dt className="text-xs text-emerald-100/70">Active</dt><dd className="money mt-0.5 text-lg font-semibold">4</dd></div>
          <div className="pl-4"><dt className="text-xs text-emerald-100/70">Tracked</dt><dd className="money mt-0.5 text-lg font-semibold">4</dd></div>
          <div className="pl-4"><dt className="text-xs text-emerald-100/70">Due in 7 days</dt><dd className="money mt-0.5 text-lg font-semibold">2</dd></div>
        </dl>
      </div>
      <ul className="card mt-3 divide-y divide-[#e7ede8] dark:divide-neutral-800">
        {PREVIEW.map((s) => (
          <li key={s.name} className="flex items-center gap-3 px-5 py-3.5">
            <BrandAvatar name={s.name} color={s.color} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{s.name}</p>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">{s.note}</p>
            </div>
            <p className="money text-sm font-semibold">{formatMoney(s.price)}<span className="font-normal text-neutral-500 dark:text-neutral-400">/mo</span></p>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function LandingPage() {
  return (
    <div className="min-h-svh">
      <header
        className="sticky top-0 z-40 border-b rule bg-white/90 backdrop-blur dark:bg-[#0c100e]/90"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-2 px-4 sm:gap-6 sm:px-6">
          <Logo textClassName="hidden min-[430px]:block" />
          <nav className="flex shrink-0 items-center gap-1 sm:gap-2" aria-label="Main">
            <ThemeToggle />
            <Link to="/login" className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-[10px] px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-accent-50 dark:text-neutral-200 dark:hover:bg-neutral-800">Log in</Link>
            <Link to="/signup" className="btn-primary min-h-[40px] px-4 py-2">Sign up</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 sm:px-6">
        <section className="grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
          <div>
            <h1 className="font-display text-[2.6rem] font-semibold leading-[1.05] tracking-tight sm:text-6xl">
              Every subscription you pay for, on one statement.
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-neutral-600 dark:text-neutral-400">
              Add Netflix, Spotify, cloud storage and the rest. See your monthly and yearly
              total, and what renews next — before it charges you.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link to="/signup" className="btn-primary px-6 py-3 text-base">Create free account</Link>
              <Link to="/login" className="btn-ghost px-6 py-3 text-base">Log in</Link>
            </div>
            <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400">Free to use. No card required.</p>
          </div>
          <Preview />
        </section>
        <section className="border-t rule py-12" aria-labelledby="features-heading">
          <h2 id="features-heading" className="font-display text-2xl font-semibold tracking-tight">What it does</h2>
          <div className="mt-4 divide-y divide-[#e7ede8] dark:divide-neutral-800">
            {FEATURES.map((f) => (
              <div key={f.title} className="grid gap-1 py-5 sm:grid-cols-[16rem_1fr] sm:gap-8">
                <h3 className="font-semibold">{f.title}</h3>
                <p className="max-w-xl text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">{f.text}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="border-t rule py-12">
          <h2 className="font-display text-2xl font-semibold tracking-tight">Getting started</h2>
          <ol className="mt-6 space-y-4">
            {['Create an account with your email or phone number.', 'Add your subscriptions — pick from popular services or add your own.', 'Check the dashboard to see totals and upcoming renewals.'].map((t, i) => (
              <li key={t} className="flex items-baseline gap-4">
                <span className="display-num text-xl font-semibold text-accent-700 dark:text-accent-300">{i + 1}</span>
                <p className="text-neutral-700 dark:text-neutral-300">{t}</p>
              </li>
            ))}
          </ol>
          <Link to="/signup" className="btn-primary mt-8 px-6 py-3">Create free account</Link>
        </section>
      </main>
      <footer className="border-t rule bg-white pb-safe dark:bg-[#0c100e]">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-neutral-500 dark:text-neutral-400 sm:flex-row sm:px-6">
          <Logo size={26} />
          <nav className="flex gap-6" aria-label="Footer">
            <Link to="/login" className="hover:text-neutral-900 dark:hover:text-neutral-50">Log in</Link>
            <Link to="/signup" className="hover:text-neutral-900 dark:hover:text-neutral-50">Sign up</Link>
            <Link to="/terms" className="hover:text-neutral-900 dark:hover:text-neutral-50">Terms</Link>
          </nav>
          <p>© {new Date().getFullYear()} Subscription Manager</p>
        </div>
      </footer>
    </div>
  )
}
