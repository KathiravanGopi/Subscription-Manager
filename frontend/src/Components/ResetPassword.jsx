import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import { resetPasswordWithToken } from '../redux/authSlice'
import { AuthError, AuthLayout, PasswordField } from './AuthLayout'
import { Spinner } from './ui'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { handleSubmit, register, watch, formState: { errors } } = useForm()
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const submit = async (data) => {
    setError(null)
    setSubmitting(true)
    const action = await dispatch(
      resetPasswordWithToken({ token, newPassword: data.password }),
    )
    setSubmitting(false)
    if (resetPasswordWithToken.fulfilled.match(action)) {
      toast.success('Password updated — log in with your new password.')
      navigate('/login')
    } else {
      setError(
        action.payload ||
          'This reset link is invalid or has expired. Request a new one and try again.',
      )
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a new password for your account."
      footer={
        <>
          Need a fresh link?{' '}
          <Link to="/forgot-password" className="font-semibold text-accent-700 dark:text-accent-300 hover:text-accent-700 dark:hover:text-accent-300">
            Request one
          </Link>
        </>
      }
    >
      {!token ? (
        <div className="text-center" role="alert">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
            <ExclamationTriangleIcon className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
            This page needs the reset link from your email. Open that link, or request
            a new one below.
          </p>
          <Link to="/forgot-password" className="btn-primary mt-6 w-full py-3">
            Request a reset link
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
          <AuthError message={error} />
          <PasswordField
            id="password"
            label="New password"
            autoComplete="new-password"
            placeholder="At least 6 characters"
            error={errors.password?.message}
            {...register('password', {
              required: 'Choose a new password',
              minLength: { value: 6, message: 'Password must be at least 6 characters' },
            })}
          />
          <PasswordField
            id="confirmPassword"
            label="Confirm new password"
            autoComplete="new-password"
            placeholder="Repeat your new password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword', {
              required: 'Confirm your new password',
              validate: (v) => v === watch('password') || 'Passwords do not match',
            })}
          />
          <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-base">
            {submitting && <Spinner className="h-4 w-4" />}
            {submitting ? 'Updating…' : 'Update password'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
