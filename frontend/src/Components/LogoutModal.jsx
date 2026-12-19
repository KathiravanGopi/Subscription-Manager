import { ConfirmDialog } from './ui'

export default function LogoutModal({ isOpen, onClose, onConfirm, loading = false }) {
  return (
    <ConfirmDialog
      open={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Sign out?"
      message="You will need to log in again to see your subscriptions and upcoming renewals."
      confirmLabel={loading ? 'Signing out…' : 'Sign out'}
      danger
      loading={loading}
    />
  )
}
