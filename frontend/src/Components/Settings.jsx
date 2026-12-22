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
import { useTheme } from '../lib/theme'

function SettingRow({ icon: Icon, title, text, action, danger = false }) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 ${
        danger
          ? 'border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950'
          : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
            danger ? 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300' : 'bg-accent-50 dark:bg-accent-800/40 text-accent-700 dark:text-accent-300'
          }`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className={`font-medium ${danger ? 'text-red-700 dark:text-red-300' : 'text-neutral-900 dark:text-neutral-50'}`}>{title}</h3>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">{text}</p>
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
  const { preference, setPreference } = useTheme()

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
    <div className="mx-auto max-w-3xl ">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50 sm:text-3xl">Settings</h1>
      <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">Your account, your data, your control.</p>

      <section className="card mt-6 p-5 sm:p-6" aria-labelledby="profile-heading">
        <h2 id="profile-heading" className="font-semibold text-neutral-900 dark:text-neutral-50">Profile</h2>
        <div className="mt-4 flex items-center gap-4">
          <Avatar name={username} size={56} />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-neutral-900 dark:text-neutral-50">{username}</p>
            <p className="truncate text-sm text-neutral-600 dark:text-neutral-400">{user?.email || '—'}</p>
            {user?.phone && (
              <p className="truncate text-sm text-neutral-600 dark:text-neutral-400">
                {user.phone}
                <span className="ml-2 text-xs text-neutral-500 dark:text-neutral-400">You can log in with this number</span>
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="card mt-4 p-5 sm:p-6" aria-labelledby="account-heading">
        <h2 id="account-heading" className="font-semibold text-neutral-900 dark:text-neutral-50">Account</h2>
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
            text="Light, dark, or match your device"
            action={
              <div className="flex rounded-full border border-neutral-300 p-0.5 dark:border-neutral-700" role="group" aria-label="Theme">
                {[
                  ['light', 'Light'],
                  ['dark', 'Dark'],
                  ['system', 'System'],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setPreference(value)}
                    aria-pressed={preference === value}
                    className={`min-h-[36px] rounded-full px-3.5 text-sm font-medium transition ${
                      preference === value
                        ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                        : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            }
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
          className="inline-flex items-center gap-2 text-sm font-medium text-accent-700 dark:text-accent-300 transition hover:text-accent-700 dark:hover:text-accent-300"
        >
          <DocumentTextIcon className="h-5 w-5" aria-hidden="true" />
          Terms and Conditions
        </Link>
      </p>

      <Modal open={passwordOpen} onClose={closePassword} title="Change password">
        <form onSubmit={submitPassword} noValidate className="space-y-4">
          {formError && (
            <p role="alert" className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-700 dark:text-red-300">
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
            <p role="alert" className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-700 dark:text-red-300">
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
          <p className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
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
        <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
          This permanently deletes your account and every subscription you track.
          It cannot be undone.
        </p>
        <div className="mt-4">
          <label htmlFor="deleteConfirm" className="label">
            Type <span className="font-bold text-red-700 dark:text-red-300">DELETE</span> to confirm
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
