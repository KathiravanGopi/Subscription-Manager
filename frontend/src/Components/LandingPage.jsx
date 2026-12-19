import { Link } from 'react-router-dom'
import {
  ArrowRightIcon,
  BellAlertIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  CheckCircleIcon,
  DevicePhoneMobileIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline'
import { Background, BrandAvatar, Logo } from './ui'
import { formatMoney } from '../lib/subscriptions'

const FEATURES = [
  {
    icon: ChartBarIcon,
    title: 'Know your real monthly spend',
    text: 'Weekly, quarterly and yearly plans are converted to a monthly equivalent, so one number tells the whole story.',
  },
  {
    icon: BellAlertIcon,
    title: 'Renewals, before they surprise you',
    text: 'See what renews in the next 7 days, what is overdue, and when a free trial is about to turn into a charge.',
  },
  {
    icon: MagnifyingGlassIcon,
    title: 'Find and tidy in seconds',
    text: 'Search, filter by category or status, sort by renewal or price — and pause or cancel the ones you no longer use.',
  },
  {
    icon: DevicePhoneMobileIcon,
    title: 'Feels like an app',
    text: 'Mobile-first design you can install to your home screen. Your subscriptions are one tap away, anywhere.',
  },
]

const STEPS = [
  { title: 'Create your free account', text: 'Sign up with your email — add your phone number if you would rather log in with that.' },
  { title: 'Add your subscriptions', text: 'Tap a popular service like Netflix or Spotify, or add anything custom with its price and billing cycle.' },
  { title: 'Stay ahead of renewals', text: 'Your dashboard shows monthly and yearly spend, upcoming renewals and a category breakdown at a glance.' },
]

const PREVIEW_SUBS = [
  { name: 'Netflix', category: 'Entertainment', color: '#e50914', price: 499, note: 'Renews in 3 days' },
  { name: 'Spotify', category: 'Music', color: '#1db954', price: 119, note: 'Renews in 9 days' },
  { name: 'iCloud+', category: 'Cloud & Storage', color: '#3693f3', price: 75, note: 'Renews in 14 days' },
  { name: 'ChatGPT Plus', category: 'Software', color: '#10a37f', price: 1999, note: 'Free trial ends soon' },
]

function PreviewCard() {
  const monthly = PREVIEW_SUBS.reduce((sum, s) => sum + s.price, 0)
  return (
    <div className="glass relative mx-auto w-full max-w-md p-5 shadow-glow sm:p-6" aria-hidden="true">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Monthly spend</p>
          <p className="mt-1 text-3xl font-bold text-white">{formatMoney(monthly)}</p>
        </div>
        <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
          4 active
        </span>
      </div>
      <div className="mt-5 space-y-3">
        {PREVIEW_SUBS.map((s) => (
          <div key={s.name} className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
            <BrandAvatar name={s.name} color={s.color} size={42} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{s.name}</p>
              <p className="truncate text-xs text-slate-400">{s.note}</p>
            </div>
            <p className="text-sm font-semibold text-slate-100">
              {formatMoney(s.price)}
              <span className="text-xs font-normal text-slate-500">/mo</span>
            </p>
          </div>
        ))}
      </div>
      <div className="mt-5">
        <div className="flex justify-between text-xs text-slate-400">
          <span>Entertainment</span>
          <span>{formatMoney(499)}</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.07]">
          <div className="h-full w-[19%] rounded-full bg-gradient-to-r from-brand to-fuchsia-400" />
        </div>
        <div className="mt-3 flex justify-between text-xs text-slate-400">
          <span>Software</span>
          <span>{formatMoney(1999)}</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.07]">
          <div className="h-full w-[74%] rounded-full bg-gradient-to-r from-emerald-400 to-teal-300" />
        </div>
      </div>
    </div>
  )
}

export default function LandingPage() {
  return (
    <div className="relative min-h-dvh">
      <Background />
      <header className="pt-safe">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2" aria-label="Main">
            <Link to="/login" className="btn-ghost min-h-[40px] px-4 py-2">Log in</Link>
            <Link to="/signup" className="btn-primary min-h-[40px] px-4 py-2">Sign up free</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-2 lg:pt-16">
          <div className="animate-fade-up text-center lg:text-left">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-brand-lilac">
              <CalendarDaysIcon className="h-4 w-4" aria-hidden="true" />
              Every renewal, in one place
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Stop paying for subscriptions{' '}
              <span className="gradient-text">you forgot about.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg lg:mx-0">
              Track Netflix, Spotify, cloud storage and everything else you pay for —
              see your true monthly and yearly spend, and get ahead of every renewal
              and free-trial deadline.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link to="/signup" className="btn-primary px-7 py-3 text-base">
                Start tracking — it’s free
                <ArrowRightIcon className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link to="/login" className="btn-ghost px-7 py-3 text-base">
                I already have an account
              </Link>
            </div>
            <ul className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-slate-400 lg:justify-start">
              {['Free to use', 'No card required', 'Installable on your phone'].map((item) => (
                <li key={item} className="inline-flex items-center gap-1.5">
                  <CheckCircleIcon className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="animate-fade-up">
            <PreviewCard />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6" aria-labelledby="features-heading">
          <h2 id="features-heading" className="text-center text-3xl font-bold tracking-tight text-white">
            Built to keep your money <span className="gradient-text">under control</span>
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <article key={title} className="glass glass-hover p-6">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand/15 text-brand-lilac">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6" aria-labelledby="how-heading">
          <h2 id="how-heading" className="text-center text-3xl font-bold tracking-tight text-white">
            Up and running in <span className="gradient-text">three steps</span>
          </h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="glass p-6">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand to-fuchsia-500 font-bold text-white shadow-glow">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="glass relative overflow-hidden p-8 text-center sm:p-12">
            <div aria-hidden="true" className="absolute -top-24 left-1/2 h-64 w-[32rem] -translate-x-1/2 rounded-full bg-brand/30 blur-[90px]" />
            <div className="relative">
              <h2 className="text-3xl font-bold tracking-tight text-white">
                Your first renewal surprise could be your last.
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-slate-400">
                Add your subscriptions today and see exactly what they cost you every
                month and every year. Free, with no card required.
              </p>
              <Link to="/signup" className="btn-primary mt-7 px-7 py-3 text-base">
                Create your free account
                <ArrowRightIcon className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06] pb-safe">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6">
          <Logo size={30} />
          <nav className="flex items-center gap-6" aria-label="Footer">
            <Link to="/login" className="transition hover:text-slate-300">Log in</Link>
            <Link to="/signup" className="transition hover:text-slate-300">Sign up</Link>
            <Link to="/terms" className="transition hover:text-slate-300">Terms &amp; Conditions</Link>
          </nav>
          <p>© {new Date().getFullYear()} Subscription Manager</p>
        </div>
      </footer>
    </div>
  )
}
