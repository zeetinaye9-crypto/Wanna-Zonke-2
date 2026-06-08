// wallet.ts — Shereni Wallet shared utilities

// ── Display metadata per transaction type ─────────────────────────────────────

export const TX_META: Record<string, {
  label: string
  icon: string
  colorClass: string      // Tailwind text color
  bgClass: string         // Tailwind bg color for icon container
  amountPrefix: '+' | '−' | '~'
  description: (_tx: Partial<{ payment_method: string | null; reference_id: string | null }>) => string
}> = {
  DEPOSIT: {
    label: 'Deposit',
    icon: '📲',
    colorClass: 'text-status-success',
    bgClass: 'bg-status-success/10',
    amountPrefix: '+',
    description: (_tx) => {
      const method = _tx.payment_method ?? 'Mobile money'
      return `${method} · ${_tx.reference_id ?? 'No reference'}`
    },
  },
  BOOKING_FEE: {
    label: 'Booking fee',
    icon: '🏠',
    colorClass: 'text-status-error',
    bgClass: 'bg-sac-green/8',
    amountPrefix: '−',
    description: () => 'Platform booking fee · Landlord details unlocked',
  },
  SERVICE_PAYMENT: {
    label: 'Service payment',
    icon: '✂️',
    colorClass: 'text-status-error',
    bgClass: 'bg-sac-green/8',
    amountPrefix: '−',
    description: () => 'Grooming / service provider payment',
  },
  INVESTMENT: {
    label: 'Investment',
    icon: '📈',
    colorClass: 'text-sac-green',
    bgClass: 'bg-sac-green/8',
    amountPrefix: '−',
    description: () => 'Property investment · Held in escrow until fully funded',
  },
  REFUND: {
    label: 'Refund',
    icon: '↩️',
    colorClass: 'text-status-success',
    bgClass: 'bg-status-success/10',
    amountPrefix: '+',
    description: () => 'Refund to Shereni Wallet',
  },
  WITHDRAWAL: {
    label: 'Withdrawal',
    icon: '💸',
    colorClass: 'text-status-error',
    bgClass: 'bg-status-error/8',
    amountPrefix: '−',
    description: () => 'Withdrawal to mobile money',
  },
}

// ── Filter tab definitions ────────────────────────────────────────────────────

export const TX_FILTER_TABS = [
  { key: 'ALL',      label: 'All',      types: null },
  { key: 'DEPOSITS', label: 'Deposits', types: ['DEPOSIT', 'REFUND'] },
  { key: 'PAYMENTS', label: 'Payments', types: ['BOOKING_FEE', 'SERVICE_PAYMENT', 'INVESTMENT', 'WITHDRAWAL'] },
  { key: 'REFUNDS',  label: 'Refunds',  types: ['REFUND'] },
] as const

export type TxFilterKey = typeof TX_FILTER_TABS[number]['key']

// ── Status display ────────────────────────────────────────────────────────────

export const TX_STATUS_CONFIG: Record<string, {
  label: string
  variant: 'success' | 'gold' | 'error' | 'gray'
}> = {
  COMPLETED: { label: 'Completed',  variant: 'success' },
  PENDING:   { label: 'Pending',    variant: 'gold'    },
  FAILED:    { label: 'Failed',     variant: 'error'   },
  REFUNDED:  { label: 'Refunded',   variant: 'gray'    },
}

// ── Payment method display ────────────────────────────────────────────────────

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  ECOCASH:  'EcoCash',
  INNBUCKS: 'InnBucks',
  ONEMONEY: 'OneMoney',
  OMARI:    "O'Mari",
  WALLET:   'Shereni Wallet',
}

// ── Amount formatter ──────────────────────────────────────────────────────────

export function formatAmount(amount: number | { toNumber(): number }, prefix: '+' | '−' | '~' = '+'): string {
  const n = typeof amount === 'number' ? amount : amount.toNumber()
  return `${prefix}$${n.toFixed(2)}`
}

// ── Date formatters ───────────────────────────────────────────────────────────

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(date: Date): string {
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function timeAgo(date: Date): string {
  const diff = Date.now() - date.getTime()
  const mins  = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  const days  = Math.floor(diff / 86_400_000)
  if (mins < 2)   return 'just now'
  if (mins < 60)  return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7)   return `${days}d ago`
  return formatDate(date)
}

// ── Pending holds calculator ──────────────────────────────────────────────────
// Holds = PENDING transactions that haven't been verified yet

export function calculatePendingHolds(
  transactions: Array<{ status: string; amount: { toNumber(): number } | number; transaction_type: string }>
): number {
  return transactions
    .filter(tx => tx.status === 'PENDING')
    .reduce((sum, tx) => {
      const amt = typeof tx.amount === 'number' ? tx.amount : tx.amount.toNumber()
      return sum + amt
    }, 0)
}

// ── Wallet summary builder ────────────────────────────────────────────────────

export interface WalletSummary {
  balance: number
  pendingHolds: number
  available: number
  totalDeposited: number
  totalSpent: number
  transactionCount: number
}

export function buildWalletSummary(
  walletBalance: number | { toNumber(): number },
  transactions: Array<{
    status: string
    amount: { toNumber(): number } | number
    transaction_type: string
  }>
): WalletSummary {
  const balance = typeof walletBalance === 'number' ? walletBalance : walletBalance.toNumber()
  const pendingHolds = calculatePendingHolds(transactions)

  const completed = transactions.filter(tx => tx.status === 'COMPLETED')

  const totalDeposited = completed
    .filter(tx => ['DEPOSIT', 'REFUND'].includes(tx.transaction_type))
    .reduce((s, tx) => s + (typeof tx.amount === 'number' ? tx.amount : tx.amount.toNumber()), 0)

  const totalSpent = completed
    .filter(tx => ['BOOKING_FEE', 'SERVICE_PAYMENT', 'INVESTMENT', 'WITHDRAWAL'].includes(tx.transaction_type))
    .reduce((s, tx) => s + (typeof tx.amount === 'number' ? tx.amount : tx.amount.toNumber()), 0)

  return {
    balance,
    pendingHolds,
    available: balance - pendingHolds,
    totalDeposited,
    totalSpent,
    transactionCount: transactions.length,
  }
}

// ── Page size ─────────────────────────────────────────────────────────────────
export const TX_PAGE_SIZE = 20
