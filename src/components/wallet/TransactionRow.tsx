import Link from 'next/link'
import { Badge } from '@/components/ui/Badge'
import { TX_META, TX_STATUS_CONFIG, timeAgo, PAYMENT_METHOD_LABELS } from '@/lib/wallet'

export interface TransactionRowData {
  id: string
  transaction_type: string
  amount: number
  fee: number
  status: string
  payment_method: string | null
  reference_id: string | null
  created_at: string
  code_verified_at: string | null
}

interface TransactionRowProps {
  tx: TransactionRowData
  /** href prefix for clicking to detail view */
  detailBase?: string
}

export function TransactionRow({ tx, detailBase = '/dashboard/student/wallet' }: TransactionRowProps) {
  const meta = TX_META[tx.transaction_type] ?? TX_META['DEPOSIT']
  const statusConfig = TX_STATUS_CONFIG[tx.status] ?? { label: tx.status, variant: 'gray' as const }
  const methodLabel = tx.payment_method ? PAYMENT_METHOD_LABELS[tx.payment_method] : null
  const date = new Date(tx.created_at)

  return (
    <Link
      href={`${detailBase}/${tx.id}`}
      className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-sac-green/4 transition-colors
                 border-b border-sac-green/8 last:border-0 group"
    >
      {/* Icon */}
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.bgClass}`}>
        <span className="text-lg">{meta.icon}</span>
      </div>

      {/* Middle: label + sub-info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-text-primary truncate">{meta.label}</p>
        <p className="text-xs text-text-secondary mt-0.5 truncate">
          {methodLabel ?? meta.description(tx)} · {timeAgo(date)}
        </p>
      </div>

      {/* Right: amount + status */}
      <div className="text-right shrink-0 flex flex-col items-end gap-1">
        <span className={`text-sm font-bold ${meta.colorClass}`}>
          {meta.amountPrefix}${tx.amount.toFixed(2)}
        </span>
        <Badge variant={statusConfig.variant} className="text-[10px] px-1.5 py-0">
          {statusConfig.label}
        </Badge>
      </div>

      {/* Chevron */}
      <svg
        className="w-4 h-4 text-text-secondary/40 group-hover:text-sac-green/60 transition-colors shrink-0 -mr-1"
        fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </Link>
  )
}

// ── Skeleton loader ───────────────────────────────────────────────────────────

export function TransactionRowSkeleton() {
  return (
    <div className="flex items-center gap-3.5 px-4 py-3.5 border-b border-sac-green/8 last:border-0">
      <div className="w-10 h-10 rounded-xl bg-sac-green/8 animate-pulse shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-sac-green/8 rounded animate-pulse w-32" />
        <div className="h-3 bg-sac-green/6 rounded animate-pulse w-48" />
      </div>
      <div className="space-y-1.5 items-end flex flex-col">
        <div className="h-4 bg-sac-green/8 rounded animate-pulse w-16" />
        <div className="h-3 bg-sac-green/6 rounded animate-pulse w-12" />
      </div>
    </div>
  )
}
