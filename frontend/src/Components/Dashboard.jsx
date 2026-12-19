import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  BellAlertIcon,
  CalendarDaysIcon,
  ChartBarIcon,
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
  categoryColor,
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
import { Badge, BrandAvatar, ConfirmDialog, EmptyState, Modal, Skeleton, StatCard } from './ui'

const SORTS = [
  { value: 'renewal', label: 'Renewal date' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'name', label: 'Name A–Z' },
]

function renewalBadge(sub) {
  const { date, overdueDays } = nextRenewal(sub)
  if (!date) return null
  if (overdueDays > 0) {
    return {
      text: overdueDays === 1 ? 'Overdue by 1 day' : `Overdue by ${overdueDays} days`,
      classes: 'bg-rose-400/10 text-rose-300 ring-rose-400/40',
    }
  }
  const days = daysUntil(date)
  if (days === 0) return { text: 'Renews today', classes: 'bg-rose-400/10 text-rose-300 ring-rose-400/40' }
  if (days === 1) return { text: 'Renews tomorrow', classes: 'bg-amber-400/10 text-amber-300 ring-amber-400/40' }
  if (days <= 7) return { text: `Renews in ${days} days`, classes: 'bg-amber-400/10 text-amber-300 ring-amber-400/40' }
  return { text: `Renews in ${days} days`, classes: 'bg-white/[0.06] text-slate-300 ring-white/15' }
}

function SubscriptionCard({ sub, onEdit, onDelete, onStatusChange, busy }) {
  const status = effectiveStatus(sub)
  const meta = STATUS_META[status]
  const badge = isCountedInSpend(sub) ? renewalBadge(sub) : null
  const { date: renewalDate } = nextRenewal(sub)
  const trialDays = sub.isTrial || status === 'trial' ? daysUntil(sub.trialEndsAt) : null

  return (
    <article className="glass glass-hover flex flex-col p-5 animate-fade-up">
      <div className="flex items-start gap-3">
        <BrandAvatar sub={sub} size={52} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-white">{sub.name}</h3>
          <p className="truncate text-sm text-slate-400">{sub.category}</p>
        </div>
        <Badge classes={meta.classes}>{meta.label}</Badge>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <p className="text-xl font-bold text-white">
          {formatMoney(sub.price, sub.currency)}
          <span className="text-sm font-normal text-slate-500">
            /{String(sub.billingCycle || 'Monthly').toLowerCase().replace('ly', '')}
          </span>
        </p>
        {sub.billingCycle !== 'Monthly' && (
          <p className="text-right text-xs text-slate-500">
            ≈ {formatMoney(monthlyEquivalent(sub), sub.currency)}/month
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        {badge && <Badge classes={badge.classes}>{badge.text}</Badge>}
        {renewalDate && (
          <span className="inline-flex items-center gap-1 text-slate-400">
            <CalendarDaysIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDate(renewalDate)}
          </span>
        )}
        {trialDays !== null && trialDays !== undefined && (
          <Badge classes="bg-sky-400/10 text-sky-300 ring-sky-400/30">
            {trialDays < 0
              ? 'Trial ended'
              : trialDays === 0
                ? 'Trial ends today'
                : `Trial ends in ${trialDays}d`}
          </Badge>
        )}
        {sub.paymentMethod && <span className="text-slate-500">{sub.paymentMethod}</span>}
      </div>

      {sub.notes && <p className="mt-3 line-clamp-2 text-sm text-slate-500">{sub.notes}</p>}

      <div className="mt-5 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
        <button type="button" onClick={() => onEdit(sub)} className="btn-ghost min-h-[40px] flex-1 px-3 py-2 text-sm">
          <PencilSquareIcon className="h-4 w-4" aria-hidden="true" /> Edit
        </button>
        {status === 'paused' || status === 'cancelled' ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatusChange(sub, 'active')}
            className="btn-ghost min-h-[40px] flex-1 px-3 py-2 text-sm"
          >
            <PlayCircleIcon className="h-4 w-4" aria-hidden="true" /> Resume
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatusChange(sub, 'paused')}
            className="btn-ghost min-h-[40px] flex-1 px-3 py-2 text-sm"
          >
            <PauseCircleIcon className="h-4 w-4" aria-hidden="true" /> Pause
          </button>
        )}
        {status !== 'cancelled' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatusChange(sub, 'cancelled')}
            className="btn-ghost min-h-[40px] px-3 py-2 text-sm"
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
          className="btn-ghost min-h-[40px] px-3 py-2 text-sm text-rose-300 hover:bg-rose-400/10"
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
    <div className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {greeting}, <span className="gradient-text">{firstName}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-400">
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

      {initialLoading ? (
        <div className="mt-8 space-y-4" role="status" aria-label="Loading subscriptions">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-52" />)}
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
          <section className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Spending summary">
            <StatCard
              icon={ChartBarIcon}
              label="Monthly spend"
              value={formatMoney(Math.round(stats.monthly), stats.currency)}
              sub="Across active plans"
            />
            <StatCard
              icon={CalendarDaysIcon}
              label="Yearly spend"
              value={formatMoney(Math.round(stats.yearly), stats.currency)}
              sub="If nothing changes"
              accent="text-fuchsia-300 bg-fuchsia-400/10"
            />
            <StatCard
              icon={Squares2X2Icon}
              label="Active"
              value={stats.activeCount}
              sub={`${subs.length} tracked in total`}
              accent="text-emerald-300 bg-emerald-400/10"
            />
            <StatCard
              icon={BellAlertIcon}
              label="Due in 7 days"
              value={stats.dueSoon.length}
              sub={
                stats.dueSoon.length
                  ? stats.dueSoon.map((s) => s.name).slice(0, 2).join(', ') +
                    (stats.dueSoon.length > 2 ? ` +${stats.dueSoon.length - 2} more` : '')
                  : 'Nothing due soon'
              }
              accent="text-amber-300 bg-amber-400/10"
            />
          </section>

          {upcoming.length > 0 && (
            <section className="mt-8" aria-labelledby="upcoming-heading">
              <h2 id="upcoming-heading" className="text-lg font-semibold text-white">
                Upcoming renewals
              </h2>
              <div className="-mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
                {upcoming.map(({ sub, date, overdueDays }) => {
                  const badge = renewalBadge(sub)
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setEditing(sub)}
                      className={`glass glass-hover w-56 shrink-0 p-4 text-left ${overdueDays > 0 ? 'border-rose-400/40' : ''}`}
                    >
                      <div className="flex items-center gap-3">
                        <BrandAvatar sub={sub} size={40} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">{sub.name}</p>
                          <p className="text-xs text-slate-400">{formatDate(date)}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <p className="font-bold text-white">{formatMoney(sub.price, sub.currency)}</p>
                        {badge && <Badge classes={badge.classes}>{badge.text}</Badge>}
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {categoryBreakdown.length > 0 && (
            <section className="glass mt-6 p-5 sm:p-6" aria-labelledby="breakdown-heading">
              <h2 id="breakdown-heading" className="font-semibold text-white">
                Where the money goes
                <span className="ml-2 text-sm font-normal text-slate-500">per month</span>
              </h2>
              <div className="mt-4 space-y-3.5">
                {categoryBreakdown.map(({ name, amount }) => (
                  <div key={name}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate text-slate-300">{name}</span>
                      <span className="font-medium text-white">
                        {formatMoney(Math.round(amount), stats.currency)}
                        <span className="ml-1.5 text-xs text-slate-500">
                          {stats.monthly ? Math.round((amount / stats.monthly) * 100) : 0}%
                        </span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.07]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${stats.monthly ? Math.max(3, (amount / stats.monthly) * 100) : 0}%`,
                          background: categoryColor(name),
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="mt-10" aria-labelledby="all-heading">
            <h2 id="all-heading" className="text-lg font-semibold text-white">
              All subscriptions
              <span className="ml-2 text-sm font-normal text-slate-500">
                Showing {visible.length} of {subs.length}
              </span>
            </h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto]">
              <div className="relative">
                <MagnifyingGlassIcon
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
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
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
