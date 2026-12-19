import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import {
  clearError,
  register as registerThunk,
  selectAuthError,
  selectAuthLoading,
  selectIsAuthenticated,
} from '../redux/authSlice'
import { AuthError, AuthLayout, PasswordField } from './AuthLayout'
import { Spinner } from './ui'

// Indian mobiles (with optional +91 / 0) and general international numbers.
export const PHONE_PATTERN = /^(\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}$|^\+[1-9]\d{6,14}$/

export default function Signup() {
  const { handleSubmit, register, watch, formState: { errors } } = useForm()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const loading = useSelector(selectAuthLoading)
  const error = useSelector(selectAuthError)
  const isAuthenticated = useSelector(selectIsAuthenticated)

  useEffect(() => {
    dispatch(clearError())
  }, [dispatch])

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard', { replace: true })
  }, [isAuthenticated, navigate])

  const onSubmit = async (data) => {
    const payload = {
      name: data.name.trim(),
      email: data.email.trim(),
      password: data.password,
    }
    if (data.phone?.trim()) payload.phone = data.phone.trim()
    const action = await dispatch(registerThunk(payload))
    if (registerThunk.fulfilled.match(action)) {
      toast.success('Account created — welcome aboard!')
      navigate('/dashboard')
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Free forever. Start tracking your subscriptions in under a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-accent-700 dark:text-accent-300 hover:text-accent-700 dark:hover:text-accent-300">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <AuthError message={error} />
        <div>
          <label htmlFor="name" className="label">Your name</label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            placeholder="e.g. Kathiravan"
            className="input"
            {...register('name', {
              required: 'Enter your name',
              minLength: { value: 2, message: 'Name looks too short' },
            })}
          />
          {errors.name && <p className="field-error">{errors.name.message}</p>}
        </div>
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
        <div>
          <label htmlFor="phone" className="label">
            Phone number <span className="font-normal text-neutral-500 dark:text-neutral-400">(optional)</span>
          </label>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="+91 98765 43210"
            className="input"
            {...register('phone', {
              validate: (v) =>
                !v?.trim() ||
                PHONE_PATTERN.test(v.trim()) ||
                'Enter a valid phone number, e.g. +91 98765 43210',
            })}
          />
          {errors.phone ? (
            <p className="field-error">{errors.phone.message}</p>
          ) : (
            <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">You can log in with this too.</p>
          )}
        </div>
        <PasswordField
          id="password"
          label="Password"
          autoComplete="new-password"
          placeholder="At least 6 characters"
          error={errors.password?.message}
          {...register('password', {
            required: 'Choose a password',
            minLength: { value: 6, message: 'Password must be at least 6 characters' },
          })}
        />
        <PasswordField
          id="confirmPassword"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword', {
            required: 'Confirm your password',
            validate: (v) => v === watch('password') || 'Passwords do not match',
          })}
        />
        <div>
          <label htmlFor="terms" className="flex cursor-pointer items-start gap-3 text-sm text-neutral-600 dark:text-neutral-400">
            <input
              id="terms"
              type="checkbox"
              className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#0e6b4a]"
              {...register('terms', { required: 'Please accept the Terms and Conditions' })}
            />
            <span>
              I accept the{' '}
              <Link to="/terms" target="_blank" className="font-medium text-accent-700 dark:text-accent-300 hover:text-accent-700 dark:hover:text-accent-300">
                Terms and Conditions
              </Link>
            </span>
          </label>
          {errors.terms && <p className="field-error">{errors.terms.message}</p>}
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
          {loading && <Spinner className="h-4 w-4" />}
          {loading ? 'Creating account…' : 'Create free account'}
        </button>
      </form>
    </AuthLayout>
  )
}
