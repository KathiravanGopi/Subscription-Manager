import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  BellAlertIcon,
  CalendarDaysIcon,
  MagnifyingGlassIcon,
  PauseCircleIcon,
  PencilSquareIcon,
  PlayCircleIcon,
  PlusIcon,
  Squares2X2Icon,
  TrashIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline'
import {
  deleteSubs,
  fetchSubs,
  selectError,
  selectLoaded,
  selectLoading,
  selectSubs,
  updateSubs,
} from '../redux/subsSlice'
import { selectAuthUser } from '../redux/authSlice'
import {
  STATUS_META,
  daysUntil,
  downloadCsv,
  effectiveStatus,
  formatDate,
  formatMoney,
  isCountedInSpend,
  monthlyEquivalent,
  nextRenewal,
  yearlyEquivalent,
} from '../lib/subscriptions'
import SubscriptionForm, { formFromSub } from './SubscriptionForm'
import QuickAddChat from './QuickAddChat'
import { Badge, BrandAvatar, ConfirmDialog, EmptyState, Modal, Skeleton } from './ui'

const SORTS = [
  { value: 'renewal', label: 'Renewal date' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'name', label: 'Name A–Z' },
]

function renewalBadge(sub) {
  const verb = sub.billingCycle === 'One-time' ? 'Due' : 'Renews'
  const { date, overdueDays } = nextRenewal(sub)
  if (!date) return null
  if (overdueDays > 0) {
    return {
      text: overdueDays === 1 ? 'Overdue by 1 day' : `Overdue by ${overdueDays} days`,
      classes: 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 ring-red-200 dark:ring-red-900',
    }
  }
  const days = daysUntil(date)
  if (days === 0) return { text: `${verb} today`, classes: 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 ring-red-200 dark:ring-red-900' }
  if (days === 1) return { text: `${verb} tomorrow`, classes: 'bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300 ring-amber-200 dark:ring-amber-900' }
  if (days <= 7) return { text: `${verb} in ${days} days`, classes: 'bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300 ring-amber-200 dark:ring-amber-900' }
  return { text: `${verb} in ${days} days`, classes: 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 ring-neutral-200 dark:ring-neutral-700' }
}

function SubscriptionCard({ sub, onEdit, onDelete, onStatusChange, busy }) {
  const status = effectiveStatus(sub)
  const meta = STATUS_META[status]
  const badge = isCountedInSpend(sub) ? renewalBadge(sub) : null
  const { date: renewalDate } = nextRenewal(sub)
  const trialDays = sub.isTrial || status === 'trial' ? daysUntil(sub.trialEndsAt) : null

  return (
    <article className="flex flex-col gap-3 px-4 py-4 transition hover:bg-accent-50/50 dark:hover:bg-neutral-800/40 sm:px-5">
      <div className="flex items-start gap-3">
        <BrandAvatar sub={sub} size={40} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-neutral-900 dark:text-neutral-50">{sub.name}</h3>
          <p className="truncate text-sm text-neutral-600 dark:text-neutral-400">{sub.category}</p>
        </div>
        <Badge classes={meta.classes}>{meta.label}</Badge>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <p className="money text-lg font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
          {formatMoney(sub.price, sub.currency)}
          <span className="text-sm font-normal text-neutral-500 dark:text-neutral-400">
            {sub.billingCycle === 'One-time' ? ' one-time' : `/${String(sub.billingCycle || 'Monthly').toLowerCase().replace('ly', '')}`}
          </span>
        </p>
        {sub.billingCycle !== 'Monthly' && sub.billingCycle !== 'One-time' && (
          <p className="text-right text-xs text-neutral-500 dark:text-neutral-400">
            ≈ {formatMoney(monthlyEquivalent(sub), sub.currency)}/month
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        {badge && <Badge classes={badge.classes}>{badge.text}</Badge>}
        {renewalDate && (
          <span className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-400">
            <CalendarDaysIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDate(renewalDate)}
          </span>
        )}
        {trialDays !== null && trialDays !== undefined && (
          <Badge classes="bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 ring-neutral-200 dark:ring-neutral-700">
            {trialDays < 0
              ? 'Trial ended'
              : trialDays === 0
                ? 'Trial ends today'
                : `Trial ends in ${trialDays}d`}
          </Badge>
        )}
        {sub.paymentMethod && <span className="text-neutral-500 dark:text-neutral-400">{sub.paymentMethod}</span>}
      </div>

      {sub.notes && <p className="mt-3 line-clamp-2 text-sm text-neutral-500 dark:text-neutral-400">{sub.notes}</p>}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onEdit(sub)} className="btn-ghost min-h-[36px] px-3 py-1.5 text-sm">
          <PencilSquareIcon className="h-4 w-4" aria-hidden="true" /> Edit
        </button>
        {status === 'paused' || status === 'cancelled' ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatusChange(sub, 'active')}
            className="btn-ghost min-h-[36px] px-3 py-1.5 text-sm"
          >
            <PlayCircleIcon className="h-4 w-4" aria-hidden="true" /> Resume
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatusChange(sub, 'paused')}
            className="btn-ghost min-h-[36px] px-3 py-1.5 text-sm"
          >
            <PauseCircleIcon className="h-4 w-4" aria-hidden="true" /> Pause
          </button>
        )}
        {status !== 'cancelled' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatusChange(sub, 'cancelled')}
            className="btn-ghost min-h-[36px] border-0 px-2.5 py-1.5 text-sm"
            aria-label={`Cancel ${sub.name}`}
            title="Mark as cancelled"
          >
            <XCircleIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => onDelete(sub)}
          className="btn-ghost min-h-[36px] border-0 px-2.5 py-1.5 text-sm text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950"
          aria-label={`Delete ${sub.name}`}
          title="Delete"
        >
          <TrashIcon className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}

export default function Dashboard() {
  const dispatch = useDispatch()
  const subs = useSelector(selectSubs)
  const loading = useSelector(selectLoading)
  const loaded = useSelector(selectLoaded)
  const error = useSelector(selectError)
  const user = useSelector(selectAuthUser)

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sort, setSort] = useState('renewal')
  const [editing, setEditing] = useState(null)
  const [savingEdit, setSavingEdit] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    dispatch(fetchSubs())
  }, [dispatch])

  const firstName = (user?.name || user?.email?.split('@')[0] || 'there').split(' ')[0]
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const stats = useMemo(() => {
    const counted = subs.filter(isCountedInSpend)
    // Totals are grouped by currency; headline uses the dominant currency.
    const byCurrency = {}
    counted.forEach((s) => {
      const cur = s.currency || 'INR'
      byCurrency[cur] = (byCurrency[cur] || 0) + monthlyEquivalent(s)
    })
    const [currency = 'INR', monthly = 0] =
      Object.entries(byCurrency).sort((a, b) => b[1] - a[1])[0] || []
    const yearly = counted
      .filter((s) => (s.currency || 'INR') === currency)
      .reduce((sum, s) => sum + yearlyEquivalent(s), 0)
    const dueSoon = counted.filter((s) => {
      const { date, overdueDays } = nextRenewal(s)
      if (overdueDays > 0) return true
      const d = daysUntil(date)
      return d !== null && d <= 7
    })
    return { currency, monthly, yearly, activeCount: counted.length, dueSoon }
  }, [subs])

  const upcoming = useMemo(
    () =>
      subs
        .filter(isCountedInSpend)
        .map((s) => ({ sub: s, ...nextRenewal(s) }))
        .filter((x) => x.date)
        .sort((a, b) => (b.overdueDays - a.overdueDays) || (a.date - b.date))
        .slice(0, 6),
    [subs],
  )

  const categoryBreakdown = useMemo(() => {
    const totals = {}
    subs.filter(isCountedInSpend).forEach((s) => {
      if (s.billingCycle === 'One-time') return
      if ((s.currency || 'INR') !== stats.currency) return
      totals[s.category || 'Other'] =
        (totals[s.category || 'Other'] || 0) + monthlyEquivalent(s)
    })
    return Object.entries(totals)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
  }, [subs, stats.currency])

  const categoriesPresent = useMemo(
    () => [...new Set(subs.map((s) => s.category).filter(Boolean))].sort(),
    [subs],
  )

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    const filtered = subs.filter((s) => {
      if (category !== 'all' && s.category !== category) return false
      if (statusFilter !== 'all' && effectiveStatus(s) !== statusFilter) return false
      if (!term) return true
      return [s.name, s.category, s.billingCycle, s.notes, s.paymentMethod]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term))
    })
    const byRenewal = (a, b) => {
      const da = nextRenewal(a).date?.getTime() ?? Infinity
      const db = nextRenewal(b).date?.getTime() ?? Infinity
      return da - db
    }
    return [...filtered].sort((a, b) => {
      if (sort === 'price-desc') return monthlyEquivalent(b) - monthlyEquivalent(a)
      if (sort === 'price-asc') return monthlyEquivalent(a) - monthlyEquivalent(b)
      if (sort === 'name') return String(a.name).localeCompare(String(b.name))
      return byRenewal(a, b)
    })
  }, [subs, search, category, statusFilter, sort])

  const changeStatus = async (sub, status) => {
    setBusyId(sub.id)
    const action = await dispatch(
      updateSubs({
        id: sub.id,
        subData: { status, isActive: status === 'active' || status === 'trial' },
      }),
    )
    setBusyId(null)
    if (updateSubs.fulfilled.match(action)) {
      toast.success(
        status === 'paused'
          ? `${sub.name} paused — it no longer counts toward your spend.`
          : status === 'cancelled'
            ? `${sub.name} marked as cancelled.`
            : `${sub.name} is active again.`,
      )
    } else {
      toast.error(action.payload?.message || `Could not update ${sub.name}.`)
    }
  }

  const saveEdit = async (payload) => {
    setSavingEdit(true)
    const action = await dispatch(updateSubs({ id: editing.id, subData: payload }))
    setSavingEdit(false)
    if (updateSubs.fulfilled.match(action)) {
      toast.success(`${payload.name} updated.`)
      setEditing(null)
      return true
    }
    toast.error(action.payload?.message || 'Could not save changes. Please try again.')
    return false
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setBusyId(deleting.id)
    const action = await dispatch(deleteSubs(deleting.id))
    setBusyId(null)
    if (deleteSubs.fulfilled.match(action)) {
      toast.success(`${deleting.name} deleted.`)
      setDeleting(null)
    } else {
      toast.error(action.payload?.message || 'Could not delete. Please try again.')
    }
  }

  const initialLoading = loading && !loaded

  return (
    <div className="">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
            {greeting}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            {subs.length === 0
              ? 'Add your first subscription to see your spending at a glance.'
              : `You are tracking ${subs.length} subscription${subs.length === 1 ? '' : 's'}.`}
          </p>
        </div>
        <div className="flex gap-2">
          {subs.length > 0 && (
            <button type="button" onClick={() => downloadCsv(subs)} className="btn-ghost">
              <ArrowDownTrayIcon className="h-5 w-5" aria-hidden="true" />
              <span className="hidden sm:inline">Export CSV</span>
              <span className="sm:hidden">CSV</span>
            </button>
          )}
          <Link to="/dashboard/addSubs" className="btn-primary">
            <PlusIcon className="h-5 w-5" aria-hidden="true" /> Add subscription
          </Link>
        </div>
      </div>

      <QuickAddChat />

      {initialLoading ? (
        <div className="mt-8 space-y-4" role="status" aria-label="Loading subscriptions">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-24" />)}
          </div>
        </div>
      ) : error && !loaded ? (
        <div className="mt-8">
          <EmptyState
            icon={ArrowPathIcon}
            title="Couldn’t load your subscriptions"
            message={`${error} The server can take a few seconds to wake up — please try again.`}
            action={
              <button type="button" onClick={() => dispatch(fetchSubs())} className="btn-primary">
                <ArrowPathIcon className="h-5 w-5" aria-hidden="true" /> Try again
              </button>
            }
          />
        </div>
      ) : subs.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={Squares2X2Icon}
            title="No subscriptions yet"
            message="Add Netflix, Spotify, your gym — anything that bills you regularly — and we’ll keep track of the renewals and the real monthly cost."
            action={
              <Link to="/dashboard/addSubs" className="btn-primary px-6 py-3">
                <PlusIcon className="h-5 w-5" aria-hidden="true" /> Add your first subscription
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <section className="statement rise mt-8 px-6 py-6 sm:px-7" aria-label="Spending summary">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm text-emerald-100/80">Monthly spend</p>
                <p className="display-num mt-1 text-5xl font-semibold leading-none sm:text-6xl">{formatMoney(Math.round(stats.monthly), stats.currency)}</p>
                <p className="money mt-2.5 text-sm text-emerald-100/80">{formatMoney(Math.round(stats.yearly), stats.currency)} a year if nothing changes</p>
              </div>
              {stats.dueSoon.length > 0 && (
                <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-medium">
                  <span className="h-2 w-2 rounded-full bg-amber-300" aria-hidden="true" />
                  {stats.dueSoon.length} renewal{stats.dueSoon.length === 1 ? '' : 's'} due in 7 days
                </p>
              )}
            </div>
            <dl className="mt-6 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-5">
              <div><dt className="text-xs text-emerald-100/70">Active</dt><dd className="money mt-0.5 text-xl font-semibold">{stats.activeCount}</dd></div>
              <div className="pl-5"><dt className="text-xs text-emerald-100/70">Tracked</dt><dd className="money mt-0.5 text-xl font-semibold">{subs.length}</dd></div>
              <div className="pl-5"><dt className="text-xs text-emerald-100/70">Due in 7 days</dt><dd className="money mt-0.5 text-xl font-semibold">{stats.dueSoon.length}</dd></div>
            </dl>
          </section>

          {upcoming.length > 0 && (
            <section className="mt-8" aria-labelledby="upcoming-heading">
              <h2 id="upcoming-heading" className="font-display text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
                Upcoming renewals
              </h2>
              <div className="card mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
                {upcoming.map(({ sub, date, overdueDays }) => {
                  const badge = renewalBadge(sub)
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setEditing(sub)}
                      className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-neutral-50 dark:hover:bg-neutral-800 sm:px-5"
                    >
                      <div className="flex items-center gap-3">
                        <BrandAvatar sub={sub} size={38} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-50">{sub.name}</p>
                          <p className="text-xs text-neutral-600 dark:text-neutral-400">{formatDate(date)}</p>
                        </div>
                      </div>
                      <div className="ml-auto flex shrink-0 items-center gap-3">
                        <p className="money text-sm font-semibold text-neutral-900 dark:text-neutral-50">{formatMoney(sub.price, sub.currency)}</p>
                        {badge && <Badge classes={badge.classes}>{badge.text}</Badge>}
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {categoryBreakdown.length > 0 && (
            <section className="mt-10" aria-labelledby="breakdown-heading">
              <h2 id="breakdown-heading" className="font-display text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
                Spending by category
                <span className="ml-2 text-sm font-normal text-neutral-500 dark:text-neutral-400">per month</span>
              </h2>
              <div className="card mt-3 space-y-4 px-5 py-5 sm:px-6">
                {categoryBreakdown.map(({ name, amount }) => (
                  <div key={name}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate text-neutral-700 dark:text-neutral-300">{name}</span>
                      <span className="font-medium text-neutral-900 dark:text-neutral-50">
                        {formatMoney(Math.round(amount), stats.currency)}
                        <span className="ml-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                          {stats.monthly ? Math.round((amount / stats.monthly) * 100) : 0}%
                        </span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                      <div
                        className="h-full rounded-full bg-accent-700 transition-all dark:bg-accent-500"
                        style={{
                          width: `${stats.monthly ? Math.max(3, (amount / stats.monthly) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="mt-10" aria-labelledby="all-heading">
            <h2 id="all-heading" className="font-display text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
              All subscriptions
              <span className="ml-2 text-sm font-normal text-neutral-500 dark:text-neutral-400">
                Showing {visible.length} of {subs.length}
              </span>
            </h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto]">
              <div className="relative">
                <MagnifyingGlassIcon
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-500 dark:text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, category, notes…"
                  aria-label="Search subscriptions"
                  className="input pl-11"
                />
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Filter by category"
                className="input sm:w-44"
              >
                <option value="all">All categories</option>
                {categoriesPresent.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="input sm:w-40"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="trial">Free trial</option>
                <option value="paused">Paused</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort subscriptions"
                className="input sm:w-48"
              >
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>

            {visible.length === 0 ? (
              <div className="mt-6">
                <EmptyState
                  icon={MagnifyingGlassIcon}
                  title="Nothing matches those filters"
                  message="Try a different search, or clear the filters to see everything again."
                  action={
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => {
                        setSearch('')
                        setCategory('all')
                        setStatusFilter('all')
                      }}
                    >
                      Clear filters
                    </button>
                  }
                />
              </div>
            ) : (
              <div className="card mt-6 divide-y divide-neutral-100 dark:divide-neutral-800">
                {visible.map((sub) => (
                  <SubscriptionCard
                    key={sub.id}
                    sub={sub}
                    busy={busyId === sub.id}
                    onEdit={setEditing}
                    onDelete={setDeleting}
                    onStatusChange={changeStatus}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => !savingEdit && setEditing(null)}
        title={editing ? `Edit ${editing.name}` : 'Edit subscription'}
        wide
      >
        {editing && (
          <SubscriptionForm
            key={editing.id}
            initial={formFromSub(editing)}
            submitLabel="Save changes"
            submitting={savingEdit}
            onSubmit={saveEdit}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete subscription?"
        message={
          deleting
            ? `“${deleting.name}” will be removed from your list permanently. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        danger
        loading={Boolean(deleting && busyId === deleting.id)}
      />
    </div>
  )
}
