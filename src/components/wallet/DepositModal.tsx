'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Badge'
import { CodeEntryModal } from '@/components/wallet/CodeEntryModal'
import { getPaymentTier } from '@/lib/forensic'

type Method = 'ecocash' | 'innbucks' | 'onemoney' | 'omari'

const METHODS: { value: Method; label: string; icon: string; note: string }[] = [
  { value: 'ecocash',  label: 'EcoCash',  icon: '💚', note: 'Econet subscribers' },
  { value: 'innbucks', label: 'InnBucks', icon: '🟠', note: 'Instant transfer' },
  { value: 'onemoney', label: 'OneMoney', icon: '🔵', note: 'NetOne subscribers' },
  { value: 'omari',    label: "O'Mari",   icon: '🟣', note: 'Telecel subscribers' },
]

const AMOUNT_CHIPS = [10, 20, 50, 100]

interface DepositResult {
  transactionId: string
  code: string
  amount: number
  method: string
  instructions: string
  expires_in_minutes: number
}

interface DepositModalProps {
  onClose: () => void
}

export function DepositModal({ onClose }: DepositModalProps) {
  const router = useRouter()
  const [amount, setAmount]     = useState('')
  const [method, setMethod]     = useState<Method>('ecocash')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const [result, setResult]     = useState<DepositResult | null>(null)

  const parsedAmount = parseFloat(amount)
  const isValidAmount = !isNaN(parsedAmount) && parsedAmount >= 1 && parsedAmount <= 1000

  async function handleSubmit() {
    if (!isValidAmount) { setError('Enter an amount between $1 and $1,000.'); return }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/wallet/deposit', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ amount: parsedAmount, method }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Deposit failed. Please try again.'); return }
      setResult(data)
    } catch {
      setError('Network error. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }

  function handleVerifySuccess() {
    setResult(null)
    onClose()
    router.refresh()
  }

  // ── After API call: show code + hand off to CodeEntryModal ───────────────
  if (result) {
    const expiresAt = new Date(Date.now() + result.expires_in_minutes * 60_000).toISOString()
    const tier = getPaymentTier(result.amount)
    return (
      <CodeEntryModal
        transactionId={result.transactionId}
        amount={result.amount}
        tier={tier}
        context={`${result.method} deposit — $${result.amount.toFixed(2)}`}
        expiresAt={expiresAt}
        onSuccess={handleVerifySuccess}
        onClose={() => { setResult(null); onClose() }}
      />
    )
  }

  // ── Deposit form ─────────────────────────────────────────────────────────
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: 'rgba(4,57,39,0.35)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-full max-w-md glass-panel rounded-2xl overflow-hidden animate-fade-in">

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-sac-green/10">
          <div>
            <h2 className="font-bold text-text-primary text-base">Add funds</h2>
            <p className="text-xs text-text-secondary mt-0.5">Top up your Shereni Wallet</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-sac-green/8 flex items-center justify-center transition-colors"
            aria-label="Close"
          >
            <svg className="w-4 h-4 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-5 py-5 space-y-5">
          {error && <Alert variant="error">{error}</Alert>}

          {/* Amount input */}
          <div>
            <label className="label text-xs mb-2 block">Amount (USD)</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary font-semibold text-lg">$</span>
              <input
                type="number"
                min="1"
                max="1000"
                step="1"
                value={amount}
                onChange={e => { setAmount(e.target.value); setError(null) }}
                placeholder="0"
                className="input pl-8 text-2xl font-bold text-center tracking-tight"
              />
            </div>

            {/* Quick-pick chips */}
            <div className="flex gap-2 mt-3">
              {AMOUNT_CHIPS.map(v => (
                <button
                  key={v}
                  onClick={() => { setAmount(String(v)); setError(null) }}
                  className={`flex-1 py-2 rounded-xl text-sm font-semibold border transition-all
                    ${amount === String(v)
                      ? 'bg-sac-green text-white border-sac-green'
                      : 'bg-sac-green/6 text-sac-green border-sac-green/15 hover:bg-sac-green/12'}`}
                >
                  ${v}
                </button>
              ))}
            </div>
          </div>

          {/* Method selector */}
          <div>
            <label className="label text-xs mb-2 block">Pay via</label>
            <div className="space-y-2">
              {METHODS.map(m => (
                <label
                  key={m.value}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all
                    ${method === m.value
                      ? 'border-sac-green bg-sac-green/6'
                      : 'border-sac-green/12 bg-white/50 hover:border-sac-green/30'}`}
                >
                  <input
                    type="radio"
                    name="method"
                    value={m.value}
                    checked={method === m.value}
                    onChange={() => setMethod(m.value)}
                    className="sr-only"
                  />
                  <span className="text-xl shrink-0">{m.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-text-primary">{m.label}</p>
                    <p className="text-xs text-text-secondary">{m.note}</p>
                  </div>
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all
                    ${method === m.value ? 'border-sac-green' : 'border-sac-green/25'}`}>
                    {method === m.value && (
                      <div className="w-2 h-2 rounded-full bg-sac-green" />
                    )}
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Tier info */}
          {isValidAmount && (
            <div className="bg-sac-green/6 rounded-xl p-3 text-xs text-sac-green">
              {parsedAmount < 20
                ? '🔑 Tier 1 — You\'ll need to enter a verification code to confirm this deposit.'
                : parsedAmount <= 200
                ? '🔐 Tier 2 — You\'ll enter a code then confirm the transaction details.'
                : '🛡️ Tier 3 — You\'ll enter a code, confirm details, and your wallet PIN.'}
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <Button variant="secondary" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              loading={loading}
              disabled={!isValidAmount}
              className="flex-1"
            >
              Deposit ${isValidAmount ? parsedAmount.toFixed(2) : '–'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
