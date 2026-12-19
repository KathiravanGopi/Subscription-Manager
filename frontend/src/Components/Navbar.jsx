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
import { Avatar, Background, Logo } from './ui'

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
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink-950/70 pt-safe backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Logo to="/dashboard/view-subs" />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {TABS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand/20 text-white ring-1 ring-inset ring-brand-light/40'
                      : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                  }`
                }
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                {label === 'Add' ? 'Add subscription' : label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="max-w-[10rem] truncate text-sm font-semibold text-white">{username}</p>
              {user?.email && (
                <p className="max-w-[10rem] truncate text-xs text-slate-500">{user.email}</p>
              )}
            </div>
            <Avatar name={username} size={40} />
            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="hidden min-h-[40px] items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-slate-400 transition hover:bg-white/[0.06] hover:text-white md:inline-flex"
            >
              <ArrowRightStartOnRectangleIcon className="h-5 w-5" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-tabbar pt-6 sm:px-6 sm:pt-8">
        <Outlet />
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-ink-900/85 pb-safe backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {TABS.map(({ to, label, icon: Icon, activeIcon: ActiveIcon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition ${
                  isActive ? 'text-brand-pink' : 'text-slate-400'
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
            className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium text-slate-400 transition"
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
