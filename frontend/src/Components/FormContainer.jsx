import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { fetchSubs, postSubs, selectSubs } from '../redux/subsSlice'
import SubscriptionForm, { emptyForm } from './SubscriptionForm'
import { ConfirmDialog } from './ui'

export default function FormContainer() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const subs = useSelector(selectSubs)
  const [submitting, setSubmitting] = useState(false)
  const [name, setName] = useState('')
  const [pendingPayload, setPendingPayload] = useState(null)

  // Existing subs power the duplicate warning.
  useEffect(() => {
    dispatch(fetchSubs())
  }, [dispatch])

  const duplicateOf = useMemo(() => {
    const typed = name.trim().toLowerCase()
    if (!typed) return null
    return subs.find((s) => String(s.name).trim().toLowerCase() === typed) || null
  }, [subs, name])

  const create = async (payload) => {
    setSubmitting(true)
    const action = await dispatch(postSubs(payload))
    setSubmitting(false)
    if (postSubs.fulfilled.match(action)) {
      toast.success(`${payload.name} added — we’ll keep an eye on its renewal.`)
      navigate('/dashboard/view-subs')
      return true
    }
    const err = action.payload || {}
    if (err.code === 'DUPLICATE' || /duplicate|already exists/i.test(err.message || '')) {
      // Server-side duplicate guard: confirm, then resend with force.
      setPendingPayload(payload)
      return false
    }
    toast.error(err.message || 'Could not add the subscription. Please try again.')
    return false
  }

  const handleSubmit = async (payload) => {
    setName(payload.name)
    if (duplicateOf && !payload.force) {
      setPendingPayload(payload)
      return false
    }
    return create(payload)
  }

  const confirmDuplicate = async () => {
    const payload = { ...pendingPayload, force: true }
    setPendingPayload(null)
    await create(payload)
  }

  return (
    <div className="mx-auto max-w-3xl ">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50 sm:text-3xl">
        Add a subscription
      </h1>
      <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
        Tap a popular service to fill the basics, or add anything custom.
      </p>

      <div className="card mt-6 p-5 sm:p-7">
        <SubscriptionForm
          initial={emptyForm()}
          submitLabel="Add subscription"
          submitting={submitting}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/dashboard/view-subs')}
          showPresets
          duplicateOf={duplicateOf}
          onNameChange={setName}
        />
      </div>

      <ConfirmDialog
        open={Boolean(pendingPayload)}
        onClose={() => setPendingPayload(null)}
        onConfirm={confirmDuplicate}
        title="Add it anyway?"
        message={
          pendingPayload
            ? `You already track “${pendingPayload.name}”. Add another one with the same name?`
            : ''
        }
        confirmLabel="Yes, add anyway"
        loading={submitting}
      />
    </div>
  )
}
