import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useDispatch } from 'react-redux'
import { CheckCircleIcon } from '@heroicons/react/24/outline'
import { forgotPassword } from '../redux/authSlice'
import { AuthLayout } from './AuthLayout'
import { Spinner } from './ui'

export default function ForgotPassword() {
  const { handleSubmit, register, formState: { errors } } = useForm()
  const dispatch = useDispatch()
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)

  const submit = async (data) => {
    setSending(true)
    // Always show the same generic message, whatever the server says, so
    // this page never reveals whether an account exists for an email.
    await dispatch(forgotPassword({ email: data.email.trim() }))
    setSending(false)
    setSent(true)
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your account email and we’ll send you a link to reset it."
      footer={
        <>
          Remembered it?{' '}
          <Link to="/login" className="font-semibold text-accent-700 dark:text-accent-300 hover:text-accent-700 dark:hover:text-accent-300">
            Back to log in
          </Link>
        </>
      }
    >
      {sent ? (
        <div className="text-center" role="status">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-lg bg-accent-50 dark:bg-accent-800/40 text-accent-700 dark:text-accent-300">
            <CheckCircleIcon className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
            If an account exists for that email, a password reset link is on its way.
            Check your inbox (and spam folder) — the link expires soon, so use it promptly.
          </p>
          <Link to="/login" className="btn-primary mt-6 w-full py-3">
            Back to log in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              placeholder="you@example.com"
              className="input"
              {...register('email', {
                required: 'Enter your email',
                pattern: { value: /.+@.+\..+/, message: 'Enter a valid email address' },
              })}
            />
            {errors.email && <p className="field-error">{errors.email.message}</p>}
          </div>
          <button type="submit" disabled={sending} className="btn-primary w-full py-3 text-base">
            {sending && <Spinner className="h-4 w-4" />}
            {sending ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
