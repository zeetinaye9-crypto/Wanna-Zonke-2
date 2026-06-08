'use client'

import { useState } from 'react'
import Link from 'next/link'
import { DepositModal } from '@/components/wallet/DepositModal'

export function WalletActions() {
  const [showDeposit, setShowDeposit] = useState(false)

  return (
    <>
      <div className="grid grid-cols-2 gap-3 mb-5">
        <button
          onClick={() => setShowDeposit(true)}
          className="btn-primary text-sm flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add funds
        </button>
        <Link
          href="/dashboard/student/wallet/withdraw"
          className="btn-secondary text-sm flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
          </svg>
          Withdraw
        </Link>
      </div>

      {showDeposit && <DepositModal onClose={() => setShowDeposit(false)} />}
    </>
  )
}
