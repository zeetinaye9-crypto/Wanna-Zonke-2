'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { TierBadge, TierExplainer } from '@/components/wallet/TierBadge'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Badge'

export interface CodeEntryModalProps {
  /** The transaction_id to verify */
  transactionId: string
  /** Amount in USD — determines tier automatically */
  amount: number
  /** Tier (1|2|3) — if omitted, derived from amount */
  tier: 1 | 2 | 3
  /** Human-readable context e.g. "Booking fee · Modern Bachelor Flat" */
  context: string
  /** ISO string — when the code expires (15 min after generation) */
  expiresAt: string
  /** Called when verification succeeds */
  onSuccess: () => void
  /** Called when user dismisses the modal */
  onClose: () => void
}

type Step = 'code' | 'confirm' | 'pin' | 'success'

// Format raw input into XXXX-XXXX-XXXX or XXXXX-XXXXX-XXXXX
function formatCodeInput(raw: string, long: boolean): string {
  const clean  = raw.replace(/[^A-Z0-9]/gi, '').toUpperCase()
  const segLen = long ? 5 : 4
  const parts: string[] = []
  for (let i = 0; i < clean.length && parts.length < 3; i += segLen) {
    parts.push(clean.slice(i, i + segLen))
  }
  return parts.join('-')
}

function maxCodeLength(long: boolean): number {
  // XXXX-XXXX-XXXX = 14 chars (incl dashes), XXXXX-XXXXX-XXXXX = 17
  return long ? 17 : 14
}

export function CodeEntryModal({
  transactionId,
  amount,
  tier,
  context,
  expiresAt,
  onSuccess,
  onClose,
}: CodeEntryModalProps) {
  const long       = tier > 1
  const [step, setStep]           = useState<Step>('code')
  const [codeInput, setCodeInput] = useState('')
  const [pinInput, setPinInput]   = useState('')
  const [error, setError]         = useState<string | null>(null)
  const [loading, setLoading]     = useState(false)
  const [timeLeft, setTimeLeft]   = useState<string>('')
  const [expired, setExpired]     = useState(false)
  const codeRef = useRef<HTMLInputElement>(null)
  const pinRef  = useRef<HTMLInputElement>(null)

  // ── Countdown timer ─────────────────────────────────────────────────────
  useEffect(() => {
    const expiry = new Date(expiresAt).getTime()
    const tick = () => {
      const ms = expiry - Date.now()
      if (ms <= 0) {
        setExpired(true)
        setTimeLeft('Expired')
        return
      }
      const m = Math.floor(ms / 60_000)
      const s = Math.floor((ms % 60_000) / 1000)
      setTimeLeft(m > 0 ? `${m}m ${s}s` : `${s}s`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [expiresAt])

  // Auto-focus code input on mount
  useEffect(() => { codeRef.current?.focus() }, [])
  useEffect(() => { if (step === 'pin') pinRef.current?.focus() }, [step])

  // ── Code input handler ──────────────────────────────────────────────────
  const handleCodeChange = useCallback((raw: string) => {
    const formatted = formatCodeInput(raw, long)
    if (formatted.length <= maxCodeLength(long)) {
      setCodeInput(formatted)
      setError(null)
    }
  }, [long])

  // ── Step: validate code ──────────────────────────────────────────────────
  async function handleCodeSubmit() {
    const clean = codeInput.replace(/-/g, '')
    const expected = long ? 15 : 12
    if (clean.length < expected) {
      setError(`Please enter the full ${expected}-character code.`)
      return
    }
    if (expired) {
      setError('This code has expired. Please request a new one.')
      return
    }
    if (tier === 1) {
      // Tier 1: submit immediately
      await submit(codeInput)
    } else {
      // Tier 2 & 3: go to confirm screen
      setStep('confirm')
      setError(null)
    }
  }

  // ── Step: confirm → pin or submit ────────────────────────────────────────
  function handleConfirm() {
    if (tier === 3) {
      setStep('pin')
    } else {
      submit(codeInput)
    }
  }

  // ── Step: PIN validate ───────────────────────────────────────────────────
  function handlePinSubmit() {
    if (!/^\d{4,6}$/.test(pinInput)) {
      setError('PIN must be 4–6 digits.')
      return
    }
    submit(codeInput, pinInput)
  }

  // ── Final API call ────────────────────────────────────────────────────────
  async function submit(code: string, pin?: string) {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/wallet/verify-code', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ transaction_id: transactionId, code, pin }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Verification failed. Please try again.')
        setLoading(false)
        return
      }
      setStep('success')
      setTimeout(onSuccess, 1400)
    } catch {
      setError('Network error. Please check your connection and try again.')
      setLoading(false)
    }
  }

  // ── Backdrop ──────────────────────────────────────────────────────────────
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: 'rgba(4,57,39,0.35)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-full max-w-md glass-panel rounded-2xl overflow-hidden animate-fade-in">

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-sac-green/10">
          <div>
            <h2 className="font-bold text-text-primary text-base">Verify payment</h2>
            <p className="text-xs text-text-secondary mt-0.5 truncate max-w-[240px]">{context}</p>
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

        <div className="px-5 py-5 space-y-4">

          {/* ── Step indicator (tier 2+) ──────────────────────────────────── */}
          {tier > 1 && step !== 'success' && (
            <div className="flex items-center gap-2">
              {(['code', 'confirm', ...(tier === 3 ? ['pin'] : [])] as Step[]).map((s, i, arr) => (
                <div key={s} className="flex items-center gap-2 flex-1 last:flex-none">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0
                    ${step === s ? 'bg-sac-green text-white' :
                      arr.indexOf(step) > i ? 'bg-status-success text-white' :
                      'bg-sac-green/10 text-text-secondary'}`}>
                    {arr.indexOf(step) > i ? '✓' : i + 1}
                  </div>
                  {i < arr.length - 1 && (
                    <div className={`flex-1 h-px ${arr.indexOf(step) > i ? 'bg-status-success' : 'bg-sac-green/15'}`} />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* ── Amount + tier display ──────────────────────────────────────── */}
          {step !== 'success' && (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-extrabold text-text-primary">
                  ${amount.toFixed(2)}
                </p>
                <p className="text-xs text-text-secondary mt-0.5">Payment amount</p>
              </div>
              <TierBadge tier={tier} size="md" />
            </div>
          )}

          {/* ── STEP: code entry ──────────────────────────────────────────── */}
          {step === 'code' && (
            <>
              <TierExplainer tier={tier} />

              {/* Expiry badge */}
              <div className={`flex items-center gap-2 text-xs font-semibold rounded-lg px-3 py-2
                ${expired ? 'bg-status-error/8 text-status-error' : 'bg-sac-green/6 text-sac-green'}`}>
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {expired ? 'Code expired — request a new one' : `Expires in ${timeLeft}`}
              </div>

              {/* Code input */}
              <div>
                <label className="label text-xs mb-2 block">
                  Verification code
                  <span className="text-text-secondary font-normal ml-1">
                    ({long ? '15' : '12'} characters)
                  </span>
                </label>
                <input
                  ref={codeRef}
                  type="text"
                  value={codeInput}
                  onChange={e => handleCodeChange(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleCodeSubmit() }}
                  placeholder={long ? 'XXXXX-XXXXX-XXXXX' : 'XXXX-XXXX-XXXX'}
                  maxLength={maxCodeLength(long)}
                  className="input font-mono text-center text-lg tracking-widest uppercase"
                  disabled={expired || loading}
                  autoComplete="off"
                  spellCheck={false}
                />
                <p className="text-xs text-text-secondary mt-1.5">
                  Check your SMS or the{' '}
                  <span className="text-sac-green font-semibold">Verification Center tab</span>
                </p>
              </div>

              {error && <Alert variant="error">{error}</Alert>}

              <Button
                onClick={handleCodeSubmit}
                loading={loading}
                disabled={expired}
                className="w-full"
              >
                {tier === 1 ? 'Confirm payment' : 'Continue →'}
              </Button>
            </>
          )}

          {/* ── STEP: confirmation screen (tier 2+) ───────────────────────── */}
          {step === 'confirm' && (
            <>
              <div className="glass-card p-4 space-y-2.5">
                <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">
                  Confirm transaction details
                </p>
                {[
                  { label: 'Amount',    value: `$${amount.toFixed(2)}` },
                  { label: 'For',       value: context },
                  { label: 'From',      value: 'Shereni Wallet' },
                  { label: 'Tier',      value: `Tier ${tier} — ${tier === 2 ? 'Code + confirm' : 'Code + confirm + PIN'}` },
                ].map(r => (
                  <div key={r.label} className="flex justify-between gap-4">
                    <span className="text-sm text-text-secondary shrink-0">{r.label}</span>
                    <span className="text-sm font-semibold text-text-primary text-right">{r.value}</span>
                  </div>
                ))}
              </div>

              {error && <Alert variant="error">{error}</Alert>}

              <div className="flex gap-3">
                <Button variant="secondary" onClick={() => setStep('code')} className="flex-1">
                  ← Back
                </Button>
                <Button onClick={handleConfirm} loading={loading} className="flex-1">
                  {tier === 3 ? 'Continue to PIN →' : 'Confirm payment'}
                </Button>
              </div>
            </>
          )}

          {/* ── STEP: PIN entry (tier 3 only) ─────────────────────────────── */}
          {step === 'pin' && (
            <>
              <div className="text-center py-2">
                <div className="w-14 h-14 rounded-full bg-sac-green/10 flex items-center justify-center mx-auto mb-3">
                  <svg className="w-7 h-7 text-sac-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7.864 4.243A7.5 7.5 0 0119.5 10.5c0 2.92-.556 5.709-1.568 8.268M5.742 6.364A7.465 7.465 0 004.5 10.5a7.464 7.464 0 01-1.15 3.993m1.989 3.559A11.209 11.209 0 008.25 10.5a3.75 3.75 0 117.5 0c0 .527-.021 1.049-.064 1.565M12 10.5a14.94 14.94 0 01-3.6 9.75m6.633-4.596a18.666 18.666 0 01-2.485 5.33" />
                  </svg>
                </div>
                <p className="font-semibold text-text-primary">Enter your wallet PIN</p>
                <p className="text-xs text-text-secondary mt-1">Required for payments over $200</p>
              </div>

              {/* PIN dots display */}
              <div className="flex items-center justify-center gap-3 my-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-3.5 h-3.5 rounded-full border-2 transition-all
                      ${i < pinInput.length
                        ? 'bg-sac-green border-sac-green scale-110'
                        : 'border-sac-green/25 bg-transparent'}`}
                  />
                ))}
              </div>

              {/* Hidden PIN input */}
              <input
                ref={pinRef}
                type="password"
                inputMode="numeric"
                value={pinInput}
                onChange={e => {
                  if (/^\d{0,6}$/.test(e.target.value)) {
                    setPinInput(e.target.value)
                    setError(null)
                  }
                }}
                onKeyDown={e => { if (e.key === 'Enter') handlePinSubmit() }}
                maxLength={6}
                className="input text-center text-2xl tracking-[0.5em] font-mono"
                placeholder="••••••"
                autoComplete="current-password"
              />

              {/* Numeric keypad */}
              <div className="grid grid-cols-3 gap-2">
                {['1','2','3','4','5','6','7','8','9','','0','⌫'].map((k, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      if (k === '') return
                      if (k === '⌫') {
                        setPinInput(p => p.slice(0, -1))
                        return
                      }
                      if (pinInput.length < 6) {
                        setPinInput(p => p + k)
                        setError(null)
                      }
                    }}
                    disabled={k === ''}
                    className={`h-12 rounded-xl text-base font-semibold transition-all active:scale-95
                      ${k === '' ? 'invisible' :
                        k === '⌫' ? 'bg-status-error/8 text-status-error hover:bg-status-error/15' :
                        'bg-sac-green/6 text-text-primary hover:bg-sac-green/12'}`}
                  >
                    {k}
                  </button>
                ))}
              </div>

              {error && <Alert variant="error">{error}</Alert>}

              <div className="flex gap-3">
                <Button variant="secondary" onClick={() => { setStep('confirm'); setError(null) }} className="flex-1">
                  ← Back
                </Button>
                <Button
                  onClick={handlePinSubmit}
                  loading={loading}
                  disabled={pinInput.length < 4}
                  className="flex-1"
                >
                  Confirm payment
                </Button>
              </div>
            </>
          )}

          {/* ── STEP: success ─────────────────────────────────────────────── */}
          {step === 'success' && (
            <div className="text-center py-4 animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-status-success/10 flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-status-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-xl font-bold text-text-primary mb-1">Payment verified!</p>
              <p className="text-sm text-text-secondary">
                ${amount.toFixed(2)} processed successfully.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
