import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'
import { checkAuth, selectIsAuthenticated, selectIsChecking } from '../redux/authSlice'
import { Background, Logo, Spinner } from './ui'

export default function ProtectedRoute() {
  const dispatch = useDispatch()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const isChecking = useSelector(selectIsChecking)

  useEffect(() => {
    dispatch(checkAuth())
  }, [dispatch])

  if (isChecking) {
    return (
      <div className="relative grid min-h-svh place-items-center">
        <Background />
        <div className="flex flex-col items-center gap-4" role="status" aria-label="Loading">
          <Logo size={48} withText={false} to={null} />
          <Spinner className="h-6 w-6 text-accent-700 dark:text-accent-300" />
        </div>
      </div>
    )
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <Outlet />
}
