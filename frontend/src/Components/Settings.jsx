import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import {
  ArrowDownTrayIcon,
  DocumentTextIcon,
  EnvelopeIcon,
  KeyIcon,
  MoonIcon,
  TrashIcon,
} from '@heroicons/react/24/outline'
import {
  deleteAccount,
  resetPassword,
  resetUsername,
  selectAuthLoading,
  selectAuthUser,
} from '../redux/authSlice'
import { fetchSubs, selectSubs } from '../redux/subsSlice'
import { downloadCsv } from '../lib/subscriptions'
import { PasswordField } from './AuthLayout'
import { Avatar, Modal, Spinner } from './ui'

function SettingRow({ icon: Icon, title, text, action, danger = false }) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
        danger
          ? 'border-rose-400/25 bg-rose-400/[0.06]'
          : 'border-white/[0.07] bg-white/[0.03]'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
            danger ? 'bg-rose-400/10 text-rose-300' : 'bg-brand/15 text-brand-lilac'
          }`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className={`font-medium ${danger ? 'text-rose-200' : 'text-white'}`}>{title}</h3>
          <p className="text-sm text-slate-400">{text}</p>
        </div>
      </div>
      {action}
    </div>
  )
}

export default function Settings() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector(selectAuthUser)
  const loading = useSelector(selectAuthLoading)
  const subs = useSelector(selectSubs)

  const [passwordOpen, setPasswordOpen] = useState(false)
  const [emailOpen, setEmailOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteText, setDeleteText] = useState('')
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [emailForm, setEmailForm] = useState({ newEmail: '', currentPassword: '' })
  const [formError, setFormError] = useState(null)

  const username = user?.name || (user?.email ? user.email.split('@')[0] : 'User')

  useEffect(() => {
    dispatch(fetchSubs())
  }, [dispatch])

  const closePassword = () => {
    setPasswordOpen(false)
    setFormError(null)
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
  }
  const closeEmail = () => {
    setEmailOpen(false)
    setFormError(null)
    setEmailForm({ newEmail: '', currentPassword: '' })
  }

  const submitPassword = async (e) => {
    e.preventDefault()
    setFormError(null)
    if (passwordForm.newPassword.length < 6) {
      setFormError('New password must be at least 6 characters.')
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setFormError('New passwords do not match.')
      return
    }
    const action = await dispatch(
      resetPassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      }),
    )
    if (resetPassword.fulfilled.match(action)) {
      toast.success('Password updated.')
      closePassword()
    } else {
      setFormError(action.payload || 'Could not change your password.')
    }
  }

  const submitEmail = async (e) => {
    e.preventDefault()
    setFormError(null)
    if (!/.+@.+\..+/.test(emailForm.newEmail.trim())) {
      setFormError('Enter a valid email address.')
      return
    }
    const action = await dispatch(
      resetUsername({
        newEmail: emailForm.newEmail.trim(),
        currentPassword: emailForm.currentPassword,
      }),
    )
    if (resetUsername.fulfilled.match(action)) {
      toast.success('Email updated — please log in again with your new email.')
      closeEmail()
      navigate('/login')
    } else {
      setFormError(action.payload || 'Could not update your email.')
    }
  }

  const confirmDelete = async () => {
    const action = await dispatch(deleteAccount())
    if (deleteAccount.fulfilled.match(action)) {
      toast.success('Your account has been deleted.')
      navigate('/')
    } else {
      toast.error(action.payload || 'Could not delete your account.')
    }
  }

  const exportCsv = () => {
    if (subs.length === 0) {
      toast.info('No subscriptions to export yet.')
      return
    }
    downloadCsv(subs)
    toast.success('Subscriptions exported as CSV.')
  }

  return (
    <div className="mx-auto max-w-3xl animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Settings</h1>
      <p className="mt-1 text-sm text-slate-400">Your account, your data, your control.</p>

      <section className="glass mt-6 p-5 sm:p-6" aria-labelledby="profile-heading">
        <h2 id="profile-heading" className="font-semibold text-white">Profile</h2>
        <div className="mt-4 flex items-center gap-4">
          <Avatar name={username} size={56} />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-white">{username}</p>
            <p className="truncate text-sm text-slate-400">{user?.email || '—'}</p>
            {user?.phone && (
              <p className="truncate text-sm text-slate-400">
                {user.phone}
                <span className="ml-2 text-xs text-slate-500">You can log in with this number</span>
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="glass mt-4 p-5 sm:p-6" aria-labelledby="account-heading">
        <h2 id="account-heading" className="font-semibold text-white">Account</h2>
        <div className="mt-4 space-y-3">
          <SettingRow
            icon={KeyIcon}
            title="Change password"
            text="Update the password you log in with"
            action={
              <button type="button" onClick={() => setPasswordOpen(true)} className="btn-ghost">
                Change
              </button>
            }
          />
          <SettingRow
            icon={EnvelopeIcon}
            title="Change email"
            text="You will log in again with the new email"
            action={
              <button type="button" onClick={() => setEmailOpen(true)} className="btn-ghost">
                Update
              </button>
            }
          />
          <SettingRow
            icon={ArrowDownTrayIcon}
            title="Export subscriptions"
            text={`Download ${subs.length} subscription${subs.length === 1 ? '' : 's'} as a CSV file`}
            action={
              <button type="button" onClick={exportCsv} className="btn-ghost">
                Export CSV
              </button>
            }
          />
          <SettingRow
            icon={MoonIcon}
            title="Appearance"
            text="Dark theme — easy on the eyes, day or night"
            action={<span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs font-medium text-slate-300 ring-1 ring-inset ring-white/15">Dark</span>}
          />
          <SettingRow
            icon={TrashIcon}
            title="Delete account"
            text="Permanently delete your account and all subscriptions"
            danger
            action={
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="btn-danger min-h-[44px]"
              >
                Delete
              </button>
            }
          />
        </div>
      </section>

      <p className="mt-6 text-center">
        <Link
          to="/terms"
          className="inline-flex items-center gap-2 text-sm font-medium text-brand-lilac transition hover:text-brand-pink"
        >
          <DocumentTextIcon className="h-5 w-5" aria-hidden="true" />
          Terms and Conditions
        </Link>
      </p>

      <Modal open={passwordOpen} onClose={closePassword} title="Change password">
        <form onSubmit={submitPassword} noValidate className="space-y-4">
          {formError && (
            <p role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
              {formError}
            </p>
          )}
          <PasswordField
            id="currentPassword"
            label="Current password"
            autoComplete="current-password"
            required
            value={passwordForm.currentPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
          />
          <PasswordField
            id="newPassword"
            label="New password"
            autoComplete="new-password"
            placeholder="At least 6 characters"
            required
            value={passwordForm.newPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
          />
          <PasswordField
            id="confirmPassword"
            label="Confirm new password"
            autoComplete="new-password"
            required
            value={passwordForm.confirmPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
          />
          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={closePassword} disabled={loading} className="btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading && <Spinner className="h-4 w-4" />}
              {loading ? 'Updating…' : 'Update password'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={emailOpen} onClose={closeEmail} title="Change email">
        <form onSubmit={submitEmail} noValidate className="space-y-4">
          {formError && (
            <p role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
              {formError}
            </p>
          )}
          <div>
            <label htmlFor="newEmail" className="label">New email address</label>
            <input
              id="newEmail"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              placeholder="you@example.com"
              className="input"
              required
              value={emailForm.newEmail}
              onChange={(e) => setEmailForm({ ...emailForm, newEmail: e.target.value })}
            />
          </div>
          <PasswordField
            id="emailCurrentPassword"
            label="Current password"
            autoComplete="current-password"
            required
            value={emailForm.currentPassword}
            onChange={(e) => setEmailForm({ ...emailForm, currentPassword: e.target.value })}
          />
          <p className="rounded-2xl border border-amber-400/25 bg-amber-400/[0.08] px-4 py-3 text-sm text-amber-200">
            After updating, you’ll be signed out and can log in again with your new email
            {user?.phone ? ' (or your phone number)' : ''}.
          </p>
          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeEmail} disabled={loading} className="btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading && <Spinner className="h-4 w-4" />}
              {loading ? 'Updating…' : 'Update email'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false)
          setDeleteText('')
        }}
        title="Delete your account?"
      >
        <p className="text-sm leading-relaxed text-slate-300">
          This permanently deletes your account and every subscription you track.
          It cannot be undone.
        </p>
        <div className="mt-4">
          <label htmlFor="deleteConfirm" className="label">
            Type <span className="font-bold text-rose-300">DELETE</span> to confirm
          </label>
          <input
            id="deleteConfirm"
            type="text"
            autoComplete="off"
            placeholder="DELETE"
            className="input"
            value={deleteText}
            onChange={(e) => setDeleteText(e.target.value)}
          />
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => {
              setDeleteOpen(false)
              setDeleteText('')
            }}
            disabled={loading}
            className="btn-ghost"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            disabled={loading || deleteText !== 'DELETE'}
            className="btn-danger"
          >
            {loading && <Spinner className="h-4 w-4" />}
            {loading ? 'Deleting…' : 'Delete account'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
