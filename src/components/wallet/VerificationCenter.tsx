'use client'

import { useState, useEffect, useCallback } from 'react'
import { TierBadge } from '@/components/wallet/TierBadge'
import { CodeEntryModal } from '@/components/wallet/CodeEntryModal'
import { useRouter } from 'next/navigation'
import type { PendingCode } from '@/app/api/wallet/verification-center/route'

// ── Live countdown hook per code ──────────────────────────────────────────────
function useCountdown(expiresAt: string) {
  const [label, setLabel] = useState('')
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    const tick = () => {
      const ms = new Date(expiresAt).getTime() - Date.now()
      if (ms <= 0) { setExpired(true); setLabel('Expired'); return }
      const m = Math.floor(ms / 60_000)
      const s = Math.floor((ms % 60_000) / 1000)
      setLabel(m > 0 ? `${m}m ${s}s` : `${s}s`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [expiresAt])

  return { label, expired }
}

// ── Individual pending code card ──────────────────────────────────────────────
function PendingCodeCard({
  code,
  onVerify,
  onDismiss,
}: {
  code: PendingCode
  onVerify: (_code: PendingCode) => void
  onDismiss: (_notificationId: string) => void
}) {
  const { label: countdownLabel, expired } = useCountdown(code.expires_at)
  const [copied, setCopied] = useState(false)

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback: select the code text
    }
  }

  const txTypeLabel = code.tx_type.replace(/_/g, ' ').toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase())

  return (
    <div className={`glass-card overflow-hidden transition-all
      ${expired ? 'opacity-60' : ''}`}>

      {/* Code header */}
      <div className="px-4 pt-4 pb-3 border-b border-sac-green/8">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-text-primary truncate">{txTypeLabel}</p>
            <p className="text-xs text-text-secondary mt-0.5 truncate">{code.context}</p>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-base font-bold text-sac-green">${code.amount.toFixed(2)}</span>
            <TierBadge tier={code.tier} showLabel={false} />
          </div>
        </div>

        {/* Expiry indicator */}
        <div className={`flex items-center gap-1.5 text-xs font-semibold
          ${expired ? 'text-status-error' : countdownLabel.startsWith('0') || parseInt(countdownLabel) <= 2 ? 'text-sac-gold' : 'text-sac-green'}`}>
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {expired ? 'Expired' : `Expires in ${countdownLabel}`}
        </div>
      </div>

      {/* The code itself */}
      <div className="px-4 py-3 bg-sac-green/4">
        <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wide mb-1.5">
          Verification code
        </p>
        <div className="flex items-center gap-2">
          <div className={`flex-1 font-mono text-xl font-bold tracking-[0.2em] select-all
            ${expired ? 'text-text-secondary line-through' : 'text-sac-green'}`}>
            {code.code}
          </div>
          {!expired && (
            <button
              onClick={copyCode}
              title="Copy code"
              className="shrink-0 w-8 h-8 rounded-lg bg-sac-green/8 hover:bg-sac-green/15
                         flex items-center justify-center transition-colors"
            >
              {copied ? (
                <svg className="w-4 h-4 text-status-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-sac-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
                </svg>
              )}
            </button>
          )}
        </div>
        {code.tier > 1 && (
          <p className="text-[10px] text-text-secondary mt-1.5">
            {code.tier === 2 ? 'Requires code + confirmation screen' : 'Requires code + confirmation + PIN'}
          </p>
        )}
      </div>

      {/* Action buttons */}
      <div className="px-4 py-3 flex gap-2">
        {!expired && code.transaction_id ? (
          <button
            onClick={() => onVerify(code)}
            className="btn-primary btn-sm flex-1 text-xs"
          >
            Enter code to pay →
          </button>
        ) : !expired ? (
          <p className="text-xs text-text-secondary italic flex-1 self-center">
            Use this code when prompted during payment
          </p>
        ) : (
          <p className="text-xs text-status-error italic flex-1 self-center">
            Code expired — generate a new one
          </p>
        )}
        <button
          onClick={() => onDismiss(code.notification_id)}
          title="Dismiss"
          className="shrink-0 w-8 h-8 rounded-lg hover:bg-status-error/8 flex items-center
                     justify-center transition-colors text-text-secondary hover:text-status-error"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}

// ── Main Verification Center component ────────────────────────────────────────
export function VerificationCenter() {
  const router = useRouter()
  const [codes, setCodes]         = useState<PendingCode[]>([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState<string | null>(null)
  const [activeModal, setActiveModal] = useState<PendingCode | null>(null)

  const fetchCodes = useCallback(async () => {
    try {
      const res  = await fetch('/api/wallet/verification-center')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setCodes(data.data.pending_codes)
    } catch {
      setError('Failed to load verification codes.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchCodes() }, [fetchCodes])

  // Auto-refresh every 30 s to update countdowns + catch new codes
  useEffect(() => {
    const id = setInterval(fetchCodes, 30_000)
    return () => clearInterval(id)
  }, [fetchCodes])

  async function dismissCode(notificationId: string) {
    // Mark the notification as read (server-side)
    await fetch(`/api/notifications/${notificationId}/read`, { method: 'PUT' })
      .catch(() => null)
    setCodes(prev => prev.filter(c => c.notification_id !== notificationId))
  }

  function handleVerifySuccess() {
    setActiveModal(null)
    fetchCodes()
    router.refresh()
  }

  // ── States ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2].map(i => (
          <div key={i} className="glass-card p-4 animate-pulse space-y-3">
            <div className="flex justify-between">
              <div className="h-4 bg-sac-green/8 rounded w-40" />
              <div className="h-4 bg-sac-green/8 rounded w-16" />
            </div>
            <div className="h-7 bg-sac-green/6 rounded w-48" />
            <div className="h-8 bg-sac-green/8 rounded" />
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="glass-card p-6 text-center">
        <p className="text-status-error text-sm mb-3">{error}</p>
        <button className="btn-secondary btn-sm" onClick={fetchCodes}>Retry</button>
      </div>
    )
  }

  const activeCodes  = codes.filter(c => !c.is_expired)
  const expiredCodes = codes.filter(c => c.is_expired)

  return (
    <>
      {/* Active codes */}
      {activeCodes.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-status-success animate-pulse-green" />
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
              {activeCodes.length} active code{activeCodes.length !== 1 ? 's' : ''}
            </p>
          </div>
          {activeCodes.map(code => (
            <PendingCodeCard
              key={code.notification_id}
              code={code}
              onVerify={setActiveModal}
              onDismiss={dismissCode}
            />
          ))}
        </div>
      ) : (
        <div className="glass-card p-10 text-center">
          <div className="w-14 h-14 rounded-full bg-sac-green/8 flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-sac-green/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
          </div>
          <p className="text-sm font-medium text-text-secondary">No pending verification codes</p>
          <p className="text-xs text-text-secondary mt-1">
            Codes appear here when you initiate a payment. They&#39;re also sent to your phone via SMS.
          </p>
        </div>
      )}

      {/* Expired codes — collapsed section */}
      {expiredCodes.length > 0 && (
        <details className="mt-4">
          <summary className="text-xs font-semibold text-text-secondary uppercase tracking-wide cursor-pointer
                              hover:text-text-primary transition-colors list-none flex items-center gap-2">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
            {expiredCodes.length} expired code{expiredCodes.length !== 1 ? 's' : ''}
          </summary>
          <div className="mt-3 space-y-3">
            {expiredCodes.map(code => (
              <PendingCodeCard
                key={code.notification_id}
                code={code}
                onVerify={setActiveModal}
                onDismiss={dismissCode}
              />
            ))}
          </div>
        </details>
      )}

      {/* How codes work — shown when empty */}
      {codes.length === 0 && (
        <div className="mt-4 glass-card p-4 space-y-2.5">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
            How verification codes work
          </p>
          {[
            { icon: '1', text: 'When you make a payment, a unique code is generated.' },
            { icon: '2', text: 'The code is sent to your registered mobile number via SMS.' },
            { icon: '3', text: 'It also appears here so you can copy-paste it.' },
            { icon: '4', text: 'Enter the code to authorise the payment. Codes expire in 15 minutes.' },
          ].map(step => (
            <div key={step.icon} className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-sac-green text-white flex items-center
                               justify-center text-[10px] font-bold shrink-0 mt-0.5">
                {step.icon}
              </span>
              <p className="text-xs text-text-secondary leading-relaxed">{step.text}</p>
            </div>
          ))}
        </div>
      )}

      {/* Code entry modal */}
      {activeModal && (
        <CodeEntryModal
          transactionId={activeModal.transaction_id ?? ''}
          amount={activeModal.amount}
          tier={activeModal.tier}
          context={activeModal.context}
          expiresAt={activeModal.expires_at}
          onSuccess={handleVerifySuccess}
          onClose={() => setActiveModal(null)}
        />
      )}
    </>
  )
}
