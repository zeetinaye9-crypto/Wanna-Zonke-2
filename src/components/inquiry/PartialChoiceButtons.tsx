'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface PartialChoiceButtonsProps {
  inquiryId:       string
  holdAmount:      number   // USD, already divided by 100 — e.g. 18.00
  discountPercent: number   // e.g. 65
}

export function PartialChoiceButtons({
  inquiryId,
  holdAmount,
  discountPercent,
}: PartialChoiceButtonsProps) {
  const router  = useRouter()
  const [loading, setLoading] = useState<'PROCEED' | 'REFUND' | null>(null)
  const [error, setError]     = useState<string | null>(null)
  const [done, setDone]       = useState<'PROCEED' | 'REFUND' | null>(null)

  const discountedAmount = parseFloat((holdAmount * discountPercent / 100).toFixed(2))

  async function handleChoice(choice: 'PROCEED' | 'REFUND') {
    setLoading(choice)
    setError(null)
    try {
      const res  = await fetch(`/api/inquiries/${inquiryId}/partial-choice`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ choice }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Something went wrong. Please try again.')
        return
      }
      setDone(choice)
      router.refresh()
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(null)
    }
  }

  // ── Success state ────────────────────────────────────────────────────────────
  if (done) {
    return (
      <div className="rounded-xl border border-status-success/20 bg-status-success/6 px-4 py-3">
        <p className="text-sm font-semibold text-status-success">
          {done === 'PROCEED'
            ? `✓ Proceeding — $${discountedAmount.toFixed(2)} charged from your wallet.`
            : '✓ Refund requested — your hold has been released.'}
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-sac-gold/30 bg-yellow-50 px-4 py-4 space-y-3">
      <div>
        <p className="text-sm font-semibold text-yellow-800 mb-1">
          Decision required — expires in 48h
        </p>
        <p className="text-sm text-yellow-700 leading-relaxed">
          This inquiry didn&#39;t reach its full threshold. You can proceed at{' '}
          <span className="font-bold">{discountPercent}%</span> of the original price
          {' '}(<span className="font-bold">${discountedAmount.toFixed(2)}</span>) or receive a full refund
          of your ${holdAmount.toFixed(2)} hold.
        </p>
      </div>

      {error && (
        <p className="text-xs text-status-error font-medium">{error}</p>
      )}

      <div className="flex gap-3">
        <button
          onClick={() => handleChoice('PROCEED')}
          disabled={loading !== null}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl
                     bg-sac-green text-white text-sm font-semibold
                     hover:bg-sac-green-800 transition-colors
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading === 'PROCEED' ? (
            <>
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Processing…
            </>
          ) : (
            `Proceed ($${discountedAmount.toFixed(2)})`
          )}
        </button>

        <button
          onClick={() => handleChoice('REFUND')}
          disabled={loading !== null}
          className="flex-1 py-2.5 px-4 rounded-xl border-2 border-sac-green/20
                     text-text-primary text-sm font-semibold
                     hover:bg-sac-green/6 transition-colors
                     disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading === 'REFUND' ? (
            <>
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Processing…
            </>
          ) : (
            'Request Refund'
          )}
        </button>
      </div>
    </div>
  )
}
