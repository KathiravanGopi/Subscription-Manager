import { Suspense, lazy } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { Background, Logo, Spinner } from './Components/ui'

// Route-level code splitting: the landing page no longer ships the whole app.
const LandingPage = lazy(() => import('./Components/LandingPage'))
const Login = lazy(() => import('./Components/Login'))
const Signup = lazy(() => import('./Components/Signup'))
const ForgotPassword = lazy(() => import('./Components/ForgotPassword'))
const ResetPassword = lazy(() => import('./Components/ResetPassword'))
const TermsAndConditions = lazy(() => import('./Components/TermsAndConditions'))
const Navbar = lazy(() => import('./Components/Navbar'))
const Dashboard = lazy(() => import('./Components/Dashboard'))
const FormContainer = lazy(() => import('./Components/FormContainer'))
const Settings = lazy(() => import('./Components/Settings'))
const ProtectedRoute = lazy(() => import('./Components/ProtectedRoute'))
const NotFound = lazy(() => import('./Components/NotFound'))

function PageFallback() {
  return (
    <div className="relative grid min-h-svh place-items-center" role="status" aria-label="Loading">
      <Background />
      <div className="flex flex-col items-center gap-4">
        <Logo size={48} withText={false} to={null} />
        <Spinner className="h-6 w-6 text-accent-700 dark:text-accent-300" />
      </div>
    </div>
  )
}

const page = (element) => <Suspense fallback={<PageFallback />}>{element}</Suspense>

const router = createBrowserRouter([
  { path: '/', element: page(<LandingPage />) },
  { path: '/login', element: page(<Login />) },
  { path: '/signup', element: page(<Signup />) },
  { path: '/forgot-password', element: page(<ForgotPassword />) },
  { path: '/reset-password', element: page(<ResetPassword />) },
  { path: '/terms', element: page(<TermsAndConditions />) },
  {
    path: '/dashboard',
    element: page(<ProtectedRoute />),
    children: [
      {
        path: '',
        element: page(<Navbar />),
        children: [
          { index: true, element: <Navigate to="/dashboard/view-subs" replace /> },
          { path: 'addSubs', element: page(<FormContainer />) },
          { path: 'view-subs', element: page(<Dashboard />) },
          { path: 'settings', element: page(<Settings />) },
          { path: '*', element: page(<NotFound />) },
        ],
      },
    ],
  },
  { path: '*', element: page(<NotFound />) },
])

export default router
