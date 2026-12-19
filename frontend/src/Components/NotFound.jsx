import { Link } from 'react-router-dom'
import { HomeIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { Background, Logo } from './ui'

export default function NotFound() {
  return (
    <div className="relative grid min-h-dvh place-items-center px-4 py-12">
      <Background />
      <div className="card w-full max-w-md p-8 text-center ">
        <div className="flex justify-center">
          <Logo size={48} withText={false} to={null} />
        </div>
        <p className=" mt-6 text-6xl font-bold tracking-tight">404</p>
        <h1 className="mt-2 text-xl font-semibold text-neutral-900 dark:text-neutral-50">This page doesn’t exist</h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          The link may be old, or the page may have moved. Your subscriptions are
          still right where you left them.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link to="/dashboard/view-subs" className="btn-primary">
            <HomeIcon className="h-5 w-5" aria-hidden="true" /> Go to dashboard
          </Link>
          <Link to="/" className="btn-ghost">
            <MagnifyingGlassIcon className="h-5 w-5" aria-hidden="true" /> Back to home
          </Link>
        </div>
      </div>
    </div>
  )
}
