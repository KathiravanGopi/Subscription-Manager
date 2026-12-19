import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import {
  clearError,
  login,
  selectAuthError,
  selectAuthLoading,
  selectIsAuthenticated,
} from '../redux/authSlice'
import { AuthError, AuthLayout, PasswordField } from './AuthLayout'
import { Spinner } from './ui'

export default function Login() {
  const { handleSubmit, register, formState: { errors } } = useForm()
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

  const submit = async (data) => {
    const action = await dispatch(
      login({ identifier: data.identifier.trim(), password: data.password }),
    )
    if (login.fulfilled.match(action)) {
      toast.success('Welcome back!')
      navigate('/dashboard')
    }
    // Failure is shown inline from redux state (and stays put — no loop).
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to see your subscriptions and upcoming renewals."
      footer={
        <>
          Don’t have an account?{' '}
          <Link to="/signup" className="font-semibold text-accent-700 dark:text-accent-300 hover:text-accent-700 dark:hover:text-accent-300">
            Create one free
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <AuthError message={error} />
        <div>
          <label htmlFor="identifier" className="label">Email or phone number</label>
          <input
            id="identifier"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            placeholder="you@example.com or +91 98765 43210"
            className="input"
            {...register('identifier', {
              required: 'Enter your email or phone number',
              validate: (v) =>
                /.+@.+\..+/.test(v.trim()) ||
                /^\+?[\d\s-]{7,15}$/.test(v.trim()) ||
                'Enter a valid email or phone number',
            })}
          />
          {errors.identifier && <p className="field-error">{errors.identifier.message}</p>}
        </div>
        <PasswordField
          id="password"
          label="Password"
          autoComplete="current-password"
          placeholder="Your password"
          error={errors.password?.message}
          {...register('password', { required: 'Enter your password' })}
        />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-medium text-accent-700 dark:text-accent-300 hover:text-accent-700 dark:hover:text-accent-300">
            Forgot password?
          </Link>
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
          {loading && <Spinner className="h-4 w-4" />}
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthLayout>
  )
}
