import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import { ChatBubbleLeftRightIcon, CheckIcon, PaperAirplaneIcon, XMarkIcon } from '@heroicons/react/24/outline'
import axiosInstance from '../config/axiosInstance'
import { postSubs } from '../redux/subsSlice'
import { parseChatText } from '../lib/chatParse'
import { BILLING_CYCLES, CURRENCIES, FORM_CATEGORIES, formatDate, formatMoney, toDateInput } from '../lib/subscriptions'

const EXAMPLES = ['Credit card statement 12450 due Jan 5', 'Netflix 649 monthly']

/**
 * Quick-add chat: type a bill/subscription in plain words, review the
 * parsed draft on a confirm card, save only on confirm. Parsing is
 * rule-based (backend, local fallback); nothing is saved while typing.
 */
export default function QuickAddChat() {
  const dispatch = useDispatch()
  const [text, setText] = useState('')
  const [draft, setDraft] = useState(null)
  const [parsing, setParsing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [duplicate, setDuplicate] = useState(false)

  const parse = async (value) => {
    const input = (value ?? text).trim()
    if (!input || parsing) return
    setParsing(true)
    setDuplicate(false)
    let parsed = null
    try {
      const res = await axiosInstance.post('/subscriptions/parse-chat', { text: input })
      parsed = res.data?.draft
    } catch {
      parsed = null // backend older/offline: local rules still work
    }
    if (!parsed) parsed = parseChatText(input)
    setDraft({
      name: parsed.name || '',
      price: parsed.price ?? '',
      currency: parsed.currency || 'INR',
      category: FORM_CATEGORIES.some((c) => c.value === parsed.category) ? parsed.category : 'Other',
      billingCycle: BILLING_CYCLES.includes(parsed.billingCycle) ? parsed.billingCycle : 'Monthly',
      nextBillingDate: parsed.nextBillingDate || '',
    })
    setParsing(false)
  }

  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }))

  const save = async (force = false) => {
    if (!draft || saving) return
    if (!draft.name.trim()) return toast.error('Give it a name first.')
    if (!(Number(draft.price) > 0)) return toast.error('Enter the amount to add it.')
    setSaving(true)
    const action = await dispatch(postSubs({
      name: draft.name.trim(),
      category: draft.category,
      price: Number(draft.price),
      currency: draft.currency,
      billingCycle: draft.billingCycle,
      nextBillingDate: draft.nextBillingDate || undefined,
      startDate: toDateInput(new Date()),
      status: 'active',
      autoRenew: draft.billingCycle !== 'One-time',
      ...(force ? { force: true } : {}),
    }))
    setSaving(false)
    if (postSubs.fulfilled.match(action)) {
      toast.success(`${draft.name.trim()} added to your dashboard.`)
      setDraft(null)
      setText('')
      setDuplicate(false)
    } else if (action.payload?.code === 'DUPLICATE') {
      setDuplicate(true)
    } else {
      toast.error(action.payload?.message || 'Could not add it. Please try again.')
    }
  }

  return (
    <section className="card mt-8 px-5 py-5 sm:px-6" aria-labelledby="quick-add-heading">
      <h2 id="quick-add-heading" className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
        <ChatBubbleLeftRightIcon className="h-5 w-5 text-accent-700 dark:text-accent-400" aria-hidden="true" />
        Add by telling me
      </h2>
      <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
        Type a bill or subscription in plain words — you confirm before anything is saved.
      </p>

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => { e.preventDefault(); parse() }}
      >
        <label className="sr-only" htmlFor="quick-add-input">Describe a bill or subscription</label>
        <input
          id="quick-add-input"
          className="input flex-1"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. Credit card statement 12450 due Jan 5"
          maxLength={500}
          autoComplete="off"
        />
        <button type="submit" className="btn-primary shrink-0" disabled={parsing || !text.trim()}>
          <PaperAirplaneIcon className="h-5 w-5" aria-hidden="true" />
          <span className="hidden sm:inline">{parsing ? 'Reading…' : 'Read it'}</span>
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            className="rounded-full border border-neutral-200 px-3 py-1.5 text-xs text-neutral-600 transition hover:border-accent-300 hover:text-accent-800 dark:border-neutral-700 dark:text-neutral-300 dark:hover:text-accent-200"
            onClick={() => { setText(ex); parse(ex) }}
          >
            {ex}
          </button>
        ))}
      </div>

      {draft && (
        <div className="mt-5 border-t border-neutral-100 pt-5 dark:border-neutral-800" aria-live="polite">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            I read this as{' '}
            <strong className="text-neutral-900 dark:text-neutral-50">{draft.name || '—'}</strong>
            {Number(draft.price) > 0 && (
              <> · <span className="money font-semibold text-neutral-900 dark:text-neutral-50">{formatMoney(Number(draft.price), draft.currency)}</span></>
            )}
            {' '}· {draft.billingCycle === 'One-time' ? 'one-time bill' : draft.billingCycle.toLowerCase()}
            {draft.nextBillingDate && <> · due {formatDate(draft.nextBillingDate)}</>}
            . Check it, fix anything, then add.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Name
              <input className="input mt-1" value={draft.name} onChange={(e) => set('name', e.target.value)} />
            </label>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Amount
              <input className="input mt-1" type="number" min="0" step="any" inputMode="decimal"
                value={draft.price} onChange={(e) => set('price', e.target.value)} placeholder="0" />
            </label>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Due / renewal date
              <input className="input mt-1" type="date" value={draft.nextBillingDate}
                onChange={(e) => set('nextBillingDate', e.target.value)} />
            </label>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Type
              <select className="input mt-1" value={draft.billingCycle} onChange={(e) => set('billingCycle', e.target.value)}>
                {BILLING_CYCLES.map((c) => <option key={c} value={c}>{c === 'One-time' ? 'One-time bill' : c}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Category
              <select className="input mt-1" value={draft.category} onChange={(e) => set('category', e.target.value)}>
                {FORM_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Currency
              <select className="input mt-1" value={draft.currency} onChange={(e) => set('currency', e.target.value)}>
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
          </div>

          {duplicate && (
            <p className="mt-4 rounded-[10px] bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200" role="alert">
              You already track something with this name. Add it anyway as a separate entry?
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className="btn-primary" disabled={saving} onClick={() => save(duplicate)}>
              <CheckIcon className="h-5 w-5" aria-hidden="true" />
              {saving ? 'Adding…' : duplicate ? 'Add anyway' : 'Add to dashboard'}
            </button>
            <button type="button" className="btn-ghost" disabled={saving}
              onClick={() => { setDraft(null); setDuplicate(false) }}>
              <XMarkIcon className="h-5 w-5" aria-hidden="true" /> Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
