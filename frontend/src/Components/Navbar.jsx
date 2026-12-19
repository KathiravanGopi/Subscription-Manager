import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  ArrowRightStartOnRectangleIcon,
  Cog6ToothIcon,
  HomeIcon,
  PlusCircleIcon,
} from '@heroicons/react/24/outline'
import {
  Cog6ToothIcon as CogSolid,
  HomeIcon as HomeSolid,
  PlusCircleIcon as PlusSolid,
} from '@heroicons/react/24/solid'
import { toast } from 'react-toastify'
import { logoutUser, selectAuthLoading, selectAuthUser } from '../redux/authSlice'
import LogoutModal from './LogoutModal'
import { Avatar, Background, Logo, ThemeToggle } from './ui'

const TABS = [
  { to: '/dashboard/view-subs', label: 'Dashboard', icon: HomeIcon, activeIcon: HomeSolid },
  { to: '/dashboard/addSubs', label: 'Add', icon: PlusCircleIcon, activeIcon: PlusSolid },
  { to: '/dashboard/settings', label: 'Settings', icon: Cog6ToothIcon, activeIcon: CogSolid },
]

export default function Navbar() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector(selectAuthUser)
  const loading = useSelector(selectAuthLoading)
  const [logoutOpen, setLogoutOpen] = useState(false)

  const username = user?.name || (user?.email ? user.email.split('@')[0] : 'User')

  const confirmLogout = async () => {
    await dispatch(logoutUser())
    setLogoutOpen(false)
    toast.success('Signed out. See you soon!')
    navigate('/')
  }

  return (
    <div className="relative min-h-dvh">
      <Background />

      {/* Top bar */}
      <header
        className="sticky top-0 z-40 border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
          <Logo to="/dashboard/view-subs" textClassName="hidden min-[380px]:block" />
          <nav className="mx-auto hidden items-center gap-1 md:flex lg:gap-2" aria-label="Main">
            {TABS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition lg:px-4 ${
                    isActive
                      ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-50'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50'
                  }`
                }
              >
                <Icon className="hidden h-5 w-5 shrink-0 lg:block" aria-hidden="true" />
                {label === 'Add' ? (
                  <>
                    <span className="lg:hidden">Add</span>
                    <span className="hidden lg:inline">Add subscription</span>
                  </>
                ) : (
                  label
                )}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 md:ml-0">
            <ThemeToggle />
            <div className="hidden min-w-0 text-right lg:block">
              <p className="max-w-[11rem] truncate text-sm font-semibold leading-tight text-neutral-900 dark:text-neutral-50">{username}</p>
              {user?.email && (
                <p className="max-w-[11rem] truncate text-xs leading-tight text-neutral-500 dark:text-neutral-400">{user.email}</p>
              )}
            </div>
            <Avatar name={username} size={38} />
            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              aria-label="Sign out"
              title="Sign out"
              className="hidden min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-50 md:inline-flex"
            >
              <ArrowRightStartOnRectangleIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pb-tabbar pt-6 sm:px-6 sm:pt-8">
        <Outlet />
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 pb-safe md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {TABS.map(({ to, label, icon: Icon, activeIcon: ActiveIcon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition ${
                  isActive ? 'text-accent-700 dark:text-accent-300' : 'text-neutral-500 dark:text-neutral-400'
                }`
              }
            >
              {({ isActive }) => {
                const TabIcon = isActive ? ActiveIcon : Icon
                return (
                  <>
                    <TabIcon className="h-6 w-6" aria-hidden="true" />
                    {label}
                  </>
                )
              }}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium text-neutral-600 dark:text-neutral-400 transition"
          >
            <ArrowRightStartOnRectangleIcon className="h-6 w-6" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </nav>

      <LogoutModal
        isOpen={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={confirmLogout}
        loading={loading}
      />
    </div>
  )
}
