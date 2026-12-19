import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BILLING_CYCLES,
  CURRENCIES,
  FORM_CATEGORIES,
  SERVICE_PRESETS,
  addCycle,
  effectiveStatus,
  toDateInput,
} from '../lib/subscriptions'
import { BrandAvatar, Spinner } from './ui'

const COLOR_SWATCHES = [
  '#0e6b4a', '#e50914', '#1db954', '#0ea5e9', '#f59e0b',
  '#ec4899', '#10a37f', '#f97316', '#64748b',
]

export const emptyForm = () => ({
  name: '',
  category: 'Entertainment',
  price: '',
  currency: 'INR',
  billingCycle: 'Monthly',
  startDate: toDateInput(new Date()),
  nextBillingDate: toDateInput(addCycle(new Date(), 'Monthly')),
  status: 'active',
  isTrial: false,
  trialEndsAt: '',
  reminderDays: 3,
  paymentMethod: '',
  website: '',
  notes: '',
  color: '',
  autoRenew: true,
})

export const formFromSub = (sub) => ({
  name: sub.name || '',
  category: sub.category || 'Other',
  price: sub.price ?? '',
  currency: sub.currency || 'INR',
  billingCycle: sub.billingCycle || 'Monthly',
  startDate: toDateInput(sub.startDate) || toDateInput(new Date()),
  nextBillingDate: toDateInput(sub.nextBillingDate),
  status: effectiveStatus(sub),
  isTrial: Boolean(sub.isTrial) || effectiveStatus(sub) === 'trial',
  trialEndsAt: toDateInput(sub.trialEndsAt),
  reminderDays: sub.reminderDays ?? 3,
  paymentMethod: sub.paymentMethod || '',
  website: sub.website || '',
  notes: sub.notes || '',
  color: sub.color || '',
  autoRenew: sub.autoRenew !== false,
})

/** Shape sent to the API (new fields + legacy isActive kept in sync). */
export const toPayload = (form) => {
  const status = form.isTrial && form.status === 'active' ? 'trial' : form.status
  return {
    name: form.name.trim(),
    category: form.category,
    price: Number(form.price),
    currency: form.currency,
    billingCycle: form.billingCycle,
    startDate: form.startDate || undefined,
    nextBillingDate: form.nextBillingDate || undefined,
    status,
    isActive: status === 'active' || status === 'trial',
    isTrial: Boolean(form.isTrial),
    trialEndsAt: form.isTrial && form.trialEndsAt ? form.trialEndsAt : undefined,
    reminderDays: Number(form.reminderDays) || 0,
    paymentMethod: form.paymentMethod.trim() || undefined,
    website: form.website.trim() || undefined,
    notes: form.notes.trim() || undefined,
    color: form.color || undefined,
    autoRenew: Boolean(form.autoRenew),
  }
}

function Field({ label, error, children, className = '' }) {
  return (
    <div className={className}>
      <span className="label">{label}</span>
      {children}
      {error && <p className="field-error">{error}</p>}
    </div>
  )
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3 text-left"
    >
      <span>
        <span className="block text-sm font-medium text-neutral-800 dark:text-neutral-100">{label}</span>
        {hint && <span className="block text-xs text-neutral-500 dark:text-neutral-400">{hint}</span>}
      </span>
      <span
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-accent-700' : 'bg-neutral-300 dark:bg-neutral-700'}`}
      >
        <span
          className={`absolute top-0.5 h-6 w-6 rounded-full bg-white dark:bg-neutral-900 shadow transition-all ${checked ? 'left-[1.375rem]' : 'left-0.5'}`}
        />
      </span>
    </button>
  )
}

/**
 * Full subscription form, shared by Add page and Dashboard edit modal.
 * onSubmit(payload) should return true on success.
 */
export default function SubscriptionForm({
  initial,
  submitLabel = 'Add subscription',
  submitting = false,
  onSubmit,
  onCancel,
  showPresets = false,
  duplicateOf = null,
  onNameChange,
}) {
  const [form, setForm] = useState(initial || emptyForm)
  const [errors, setErrors] = useState({})
  // Only auto-suggest next billing date until the user edits it by hand.
  const nextTouched = useRef(Boolean(initial?.nextBillingDate && initial?.name))

  const set = (key, value) => {
    if (key === 'name') onNameChange?.(value)
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  useEffect(() => {
    if (nextTouched.current || !form.startDate) return
    const next = addCycle(form.startDate, form.billingCycle)
    if (next) setForm((f) => ({ ...f, nextBillingDate: toDateInput(next) }))
  }, [form.startDate, form.billingCycle])

  const categories = useMemo(() => {
    const list = [...FORM_CATEGORIES]
    if (form.category && !list.some((c) => c.value === form.category)) {
      list.unshift({ value: form.category, label: form.category })
    }
    return list
  }, [form.category])

  const applyPreset = (preset) => {
    onNameChange?.(preset.name)
    setForm((f) => ({ ...f, name: preset.name, category: preset.category, color: preset.color }))
    setErrors({})
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Give it a name, e.g. Netflix'
    if (!form.category) e.category = 'Pick a category'
    if (form.price === '' || Number.isNaN(Number(form.price))) e.price = 'Enter the price'
    else if (Number(form.price) < 0) e.price = 'Price cannot be negative'
    if (!form.startDate) e.startDate = 'When did it start?'
    if (!form.nextBillingDate) e.nextBillingDate = 'When does it renew next?'
    if (form.website && !/^https?:\/\/|^[\w-]+(\.[\w-]+)+/.test(form.website.trim())) {
      e.website = 'Enter a valid website, e.g. netflix.com'
    }
    if (form.isTrial && !form.trialEndsAt) e.trialEndsAt = 'When does the free trial end?'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    await onSubmit(toPayload(form))
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {showPresets && (
        <div>
          <span className="label">Popular services — tap to fill</span>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {SERVICE_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => applyPreset(preset)}
                aria-pressed={form.name === preset.name}
                className={`flex flex-col items-center gap-1.5 rounded-lg border p-2.5 transition active:scale-95 ${
                  form.name === preset.name
                    ? 'border-accent-700 dark:border-accent-500 bg-accent-50 dark:bg-accent-800/40'
                    : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                <BrandAvatar name={preset.name} color={preset.color} size={36} />
                <span className="w-full truncate text-center text-[11px] leading-tight text-neutral-700 dark:text-neutral-300">
                  {preset.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        <BrandAvatar name={form.name || '?'} color={form.color || undefined} size={52} />
        <div className="min-w-0 flex-1">
          <Field label="Subscription name" error={errors.name}>
            <input
              className="input"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="e.g. Netflix"
              autoComplete="off"
            />
          </Field>
        </div>
      </div>

      {duplicateOf && (
        <p role="alert" className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          You already track “{duplicateOf.name}”
          {duplicateOf.category ? ` (${duplicateOf.category})` : ''}. You can still add
          another one — we’ll ask you to confirm.
        </p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Field label="Category" error={errors.category}>
          <select className="input" value={form.category} onChange={(e) => set('category', e.target.value)}>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select
            className="input"
            value={form.status}
            onChange={(e) => {
              set('status', e.target.value)
              if (e.target.value === 'trial') set('isTrial', true)
            }}
          >
            <option value="active">Active</option>
            <option value="trial">Free trial</option>
            <option value="paused">Paused</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </Field>
        <Field label="Price" error={errors.price}>
          <input
            className="input"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={form.price}
            onChange={(e) => set('price', e.target.value)}
            placeholder="499"
          />
        </Field>
        <Field label="Currency">
          <select className="input" value={form.currency} onChange={(e) => set('currency', e.target.value)}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Billing cycle">
          <select className="input" value={form.billingCycle} onChange={(e) => set('billingCycle', e.target.value)}>
            {BILLING_CYCLES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Remind me (days before)">
          <input
            className="input"
            type="number"
            inputMode="numeric"
            min="0"
            max="30"
            value={form.reminderDays}
            onChange={(e) => set('reminderDays', e.target.value)}
          />
        </Field>
        <Field label="Start date" error={errors.startDate}>
          <input
            className="input"
            type="date"
            value={form.startDate}
            onChange={(e) => set('startDate', e.target.value)}
          />
        </Field>
        <Field label="Next billing date" error={errors.nextBillingDate}>
          <input
            className="input"
            type="date"
            value={form.nextBillingDate}
            onChange={(e) => {
              nextTouched.current = true
              set('nextBillingDate', e.target.value)
            }}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Toggle
          label="Free trial"
          hint="Track when the trial converts to paid"
          checked={form.isTrial}
          onChange={(v) => {
            set('isTrial', v)
            if (v && form.status === 'active') set('status', 'trial')
            if (!v && form.status === 'trial') set('status', 'active')
          }}
        />
        <Toggle
          label="Auto-renews"
          hint="Off if you have to renew it manually"
          checked={form.autoRenew}
          onChange={(v) => set('autoRenew', v)}
        />
      </div>

      {form.isTrial && (
        <Field label="Trial ends on" error={errors.trialEndsAt}>
          <input
            className="input"
            type="date"
            value={form.trialEndsAt}
            onChange={(e) => set('trialEndsAt', e.target.value)}
          />
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Payment method (optional)">
          <input
            className="input"
            value={form.paymentMethod}
            onChange={(e) => set('paymentMethod', e.target.value)}
            placeholder="e.g. HDFC card •• 4242, UPI"
            autoComplete="off"
          />
        </Field>
        <Field label="Website (optional)" error={errors.website}>
          <input
            className="input"
            value={form.website}
            onChange={(e) => set('website', e.target.value)}
            placeholder="e.g. netflix.com"
            autoComplete="off"
            inputMode="url"
          />
        </Field>
      </div>

      <Field label="Colour">
        <div className="flex flex-wrap items-center gap-2">
          {COLOR_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Use colour ${c}`}
              aria-pressed={form.color === c}
              onClick={() => set('color', form.color === c ? '' : c)}
              className={`h-9 w-9 rounded-full transition active:scale-90 ${
                form.color === c ? 'ring-2 ring-neutral-900 dark:ring-neutral-100 ring-offset-2' : 'ring-1 ring-neutral-200 dark:ring-neutral-700'
              }`}
              style={{ background: c }}
            />
          ))}
          <input
            type="color"
            aria-label="Custom colour"
            value={form.color || '#0e6b4a'}
            onChange={(e) => set('color', e.target.value)}
            className="h-9 w-12 cursor-pointer rounded-xl border border-neutral-200 dark:border-neutral-800 bg-transparent"
          />
        </div>
      </Field>

      <Field label="Notes (optional)">
        <textarea
          className="input min-h-[80px] resize-y"
          value={form.notes}
          onChange={(e) => set('notes', e.target.value)}
          placeholder="Shared with family, student plan, renews via app store…"
          rows={3}
        />
      </Field>

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={submitting} className="btn-ghost">
            Cancel
          </button>
        )}
        <button type="submit" disabled={submitting} className="btn-primary sm:min-w-[180px]">
          {submitting && <Spinner className="h-4 w-4" />}
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
