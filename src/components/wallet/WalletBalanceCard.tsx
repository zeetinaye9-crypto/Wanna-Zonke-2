import Link from 'next/link'
import type { WalletSummary } from '@/lib/wallet'

interface WalletBalanceCardProps {
  summary: WalletSummary
  /** Show the compact variant on dashboard overview */
  compact?: boolean
}

export function WalletBalanceCard({ summary, compact = false }: WalletBalanceCardProps) {
  const { balance, available, pendingHolds, totalDeposited, totalSpent } = summary

  if (compact) {
    return (
      <Link
        href="/dashboard/student/wallet"
        className="block gradient-hero rounded-2xl p-5 text-white hover:shadow-green-glow transition-shadow"
      >
        <p className="text-xs text-white/60 font-medium uppercase tracking-wider mb-1">
          Shereni Wallet
        </p>
        <p className="text-3xl font-extrabold tracking-tight mb-0.5">
          ${balance.toFixed(2)}
        </p>
        {pendingHolds > 0 && (
          <p className="text-xs text-white/55">
            ${available.toFixed(2)} available · ${pendingHolds.toFixed(2)} held
          </p>
        )}
        <p className="text-xs text-white/40 mt-3">Tap to view full wallet →</p>
      </Link>
    )
  }

  return (
    <div className="gradient-hero rounded-2xl overflow-hidden">
      {/* Main balance */}
      <div className="px-6 pt-7 pb-5 relative">
        {/* Decorative orb */}
        <div className="absolute top-[-20%] right-[-5%] w-48 h-48 rounded-full bg-white/5 pointer-events-none" />

        <p className="text-sm text-white/60 font-medium mb-1">Available balance</p>
        <p className="text-5xl font-extrabold text-white tracking-tight leading-none mb-1">
          ${available.toFixed(2)}
        </p>
        {pendingHolds > 0 && (
          <p className="text-sm text-white/55 mt-2">
            ${balance.toFixed(2)} total · ${pendingHolds.toFixed(2)} held in inquiries
          </p>
        )}
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10">
        <div className="px-4 py-3 text-center">
          <p className="text-[10px] text-white/50 uppercase tracking-wider mb-0.5">Total in</p>
          <p className="text-sm font-bold text-white">${totalDeposited.toFixed(2)}</p>
        </div>
        <div className="px-4 py-3 text-center">
          <p className="text-[10px] text-white/50 uppercase tracking-wider mb-0.5">Total out</p>
          <p className="text-sm font-bold text-white">${totalSpent.toFixed(2)}</p>
        </div>
        <div className="px-4 py-3 text-center">
          <p className="text-[10px] text-white/50 uppercase tracking-wider mb-0.5">On hold</p>
          <p className="text-sm font-bold text-white">${pendingHolds.toFixed(2)}</p>
        </div>
      </div>
    </div>
  )
}
