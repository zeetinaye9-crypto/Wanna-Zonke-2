import type { ReactNode } from 'react'

// ── Badge ─────────────────────────────────────────────────────────────────────
type BadgeVariant = 'green' | 'gold' | 'error' | 'success' | 'gray'

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  green:   'badge badge-green',
  gold:    'badge badge-gold',
  error:   'badge badge-error',
  success: 'badge badge-success',
  gray:    'badge badge-gray',
}

interface BadgeProps {
  children: ReactNode
  variant?: BadgeVariant
  className?: string
}

export function Badge({ children, variant = 'gray', className = '' }: BadgeProps) {
  return (
    <span className={`${BADGE_CLASSES[variant]} ${className}`}>
      {children}
    </span>
  )
}

// ── Alert banner ──────────────────────────────────────────────────────────────
type AlertVariant = 'info' | 'success' | 'warning' | 'error'

const ALERT_CLASSES: Record<AlertVariant, string> = {
  info:    'bg-sac-green/8 border-sac-green/20 text-sac-green',
  success: 'bg-status-success/8 border-status-success/20 text-status-success',
  warning: 'bg-sac-gold/20 border-sac-gold/40 text-sac-green-800',
  error:   'bg-status-error/8 border-status-error/20 text-status-error',
}

interface AlertProps {
  variant?: AlertVariant
  title?: string
  children: ReactNode
  action?: ReactNode
  className?: string
}

export function Alert({ variant = 'info', title, children, action, className = '' }: AlertProps) {
  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border ${ALERT_CLASSES[variant]} ${className}`} role="alert">
      <div className="flex-1 text-sm">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <p className="opacity-90">{children}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

// ── Divider ───────────────────────────────────────────────────────────────────
export function Divider({ label }: { label?: string }) {
  if (!label) return <hr className="border-sac-green/10" />
  return (
    <div className="flex items-center gap-4">
      <div className="flex-1 border-t border-sac-green/10" />
      <span className="text-xs text-text-secondary">{label}</span>
      <div className="flex-1 border-t border-sac-green/10" />
    </div>
  )
}
