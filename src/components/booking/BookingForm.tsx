'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { DEFAULT_SETTINGS, calculateBookingFee, validateDuration } from '@/lib/platform'

interface BookingFormProps {
  propertyId: string
  propertyTitle: string
  monthlyRent: number
  /** Current Shereni Wallet balance — used for pre-submit insufficient-funds check */
  walletBalance: number
}

type Step = 'dates' | 'review' | 'confirm' | 'success'

const { fee, base, discountApplied, discountPct } = calculateBookingFee(DEFAULT_SETTINGS)
const MAX_MONTHS = DEFAULT_SETTINGS.maxBookingMonths

export function BookingForm({ propertyId, propertyTitle, monthlyRent, walletBalance }: BookingFormProps) {
  const router = useRouter()

  const [step, setStep] = useState<Step>('dates')
  const [startDate, setStartDate] = useState('')
  const [durationMonths, setDurationMonths] = useState(3)
  const [verificationCode, setVerificationCode] = useState('')
  const [generatedCode, setGeneratedCode] = useState<string | null>(null)  // shown once after POST
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Compute end date for display
  const endDate = startDate
    ? new Date(new Date(startDate).setMonth(new Date(startDate).getMonth() + durationMonths))
    : null

  const durationCheck = validateDuration(durationMonths)

  // ── Step 1: Date selection ────────────────────────────────────────────────
  async function handleDateSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!startDate) { setError('Please select a move-in date.'); return }
    if (new Date(startDate) < new Date()) { setError('Start date must be in the future.'); return }
    if (!durationCheck.valid) { setError(durationCheck.message!); return }

    setStep('review')
  }

  // ── Step 2 → 3: Initiate booking, get verification code ──────────────────
  async function handleBookingInitiate() {
    setLoading(true)
    setError(null)

    // Client-side balance guard — server also enforces this
    if (walletBalance < fee) {
      setError('Insufficient funds. Please top up your wallet.')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ property_id: propertyId, start_date: startDate, duration_months: durationMonths }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Failed to initiate booking.')
        // Edge case: property snatched
        if (res.status === 409) {
          setTimeout(() => router.push('/housing'), 3000)
        }
        return
      }

      setGeneratedCode(data.data.verification_code)  // Show once
      setStep('confirm')
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // ── Step 3: Verify code and confirm ──────────────────────────────────────
  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    // Simulate code verification — in production this hits /api/wallet/verify-code
    // For MVP: compare plaintext code shown on screen (real impl hashes and compares)
    if (!verificationCode.trim()) {
      setError('Please enter your verification code.')
      return
    }

    if (generatedCode && verificationCode.trim().toUpperCase() !== generatedCode.toUpperCase()) {
      setError('Incorrect verification code. Please check your code and try again.')
      return
    }

    setLoading(true)

    // In production: call /api/wallet/verify-code + /api/bookings/:id/confirm
    // For now, simulate payment success after 1s
    await new Promise(r => setTimeout(r, 1000))

    setStep('success')
    setLoading(false)
  }

  const STEP_LABELS: Step[] = ['dates', 'review', 'confirm', 'success']
  const stepIndex = STEP_LABELS.indexOf(step)

  return (
    <div className="space-y-6">
      {/* Progress indicator */}
      {step !== 'success' && (
        <div className="flex items-center gap-2">
          {['Select dates', 'Review fee', 'Confirm'].map((label, i) => (
            <div key={label} className="flex items-center gap-2 flex-1">
              <div className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold shrink-0
                ${i < stepIndex ? 'bg-status-success text-white' : i === stepIndex ? 'bg-sac-green text-white' : 'bg-sac-green/10 text-text-secondary'}`}>
                {i < stepIndex ? '✓' : i + 1}
              </div>
              <span className={`text-xs hidden sm:block ${i === stepIndex ? 'text-text-primary font-semibold' : 'text-text-secondary'}`}>
                {label}
              </span>
              {i < 2 && <div className={`flex-1 h-px ${i < stepIndex ? 'bg-status-success' : 'bg-sac-green/15'}`} />}
            </div>
          ))}
        </div>
      )}

      {error && <Alert variant="error">{error}</Alert>}

      {/* ── Step 1: Choose dates ─────────────────────────────────────────── */}
      {step === 'dates' && (
        <form onSubmit={handleDateSubmit} className="space-y-5 animate-fade-in">
          <Input
            label="Move-in date"
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
            required
          />

          <div>
            <label className="label">Duration (months)</label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={1}
                max={MAX_MONTHS}
                value={durationMonths}
                onChange={e => setDurationMonths(Number(e.target.value))}
                className="flex-1 accent-sac-green h-2 rounded-full"
              />
              <span className="font-bold text-sac-green text-lg w-10 text-right">{durationMonths}</span>
            </div>
            <div className="flex justify-between text-xs text-text-secondary mt-1">
              <span>1 month</span>
              <span>{MAX_MONTHS} months (max)</span>
            </div>
            {/* Max warning */}
            {durationMonths === MAX_MONTHS && (
              <p className="text-xs text-sac-gold-500 mt-1.5 flex items-center gap-1">
                ⚠️ Maximum reservation period is {MAX_MONTHS} months.
              </p>
            )}
          </div>

          {/* Period summary */}
          {startDate && endDate && (
            <div className="glass-card p-4">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <p className="text-xs text-text-secondary">Move in</p>
                  <p className="font-bold text-text-primary">
                    {new Date(startDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-secondary">Move out</p>
                  <p className="font-bold text-text-primary">
                    {endDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>
              <div className="text-center mt-3 pt-3 border-t border-sac-green/10">
                <p className="text-xs text-text-secondary">Estimated total rent</p>
                <p className="text-lg font-bold text-text-primary">
                  ${(monthlyRent * durationMonths).toFixed(0)}
                </p>
                <p className="text-xs text-text-secondary">
                  (${monthlyRent}/month × {durationMonths} months — paid directly to landlord)
                </p>
              </div>
            </div>
          )}

          <Button type="submit" className="w-full">Continue to fee review →</Button>
        </form>
      )}

      {/* ── Step 2: Fee review ───────────────────────────────────────────── */}
      {step === 'review' && (
        <div className="space-y-5 animate-fade-in">
          <div className="glass-card p-5 space-y-4">
            <p className="font-semibold text-text-primary">Booking fee breakdown</p>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Base booking fee</span>
                <span className="font-medium">${base.toFixed(2)}</span>
              </div>
              {discountApplied > 0 && (
                <div className="flex justify-between text-sm text-status-success">
                  <span>Platform discount ({discountPct}%)</span>
                  <span>−${discountApplied.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base border-t border-sac-green/10 pt-2">
                <span>Total due now</span>
                <span className="text-sac-green">${fee.toFixed(2)}</span>
              </div>
            </div>

            <Alert variant="info">
              This booking fee secures your room. After payment, the landlord&#39;s full contact details
              and address are revealed immediately. The fee is refundable within 24 hours.
            </Alert>
          </div>

          {/* Booking summary */}
          <div className="glass-card p-4">
            <p className="text-xs text-text-secondary font-medium mb-2">Booking summary</p>
            <p className="font-semibold text-sm text-text-primary line-clamp-1">{propertyTitle}</p>
            <p className="text-xs text-text-secondary mt-1">
              {new Date(startDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · {durationMonths} month{durationMonths !== 1 ? 's' : ''} · ${monthlyRent}/mo
            </p>
          </div>

          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setStep('dates')} className="flex-1">
              ← Back
            </Button>
            <Button onClick={handleBookingInitiate} loading={loading} className="flex-1">
              Pay ${fee.toFixed(2)} →
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 3: Enter verification code ─────────────────────────────── */}
      {step === 'confirm' && (
        <form onSubmit={handleConfirm} className="space-y-5 animate-fade-in">
          <div className="glass-card p-5 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-sac-green/10 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5 text-sac-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-text-primary text-sm">Verification required</p>
                <p className="text-xs text-text-secondary mt-0.5">
                  Your verification code was sent to your phone and Verification Center.
                </p>
              </div>
            </div>

            {/* Show the code (once) — in production this is SMS only */}
            {generatedCode && (
              <div className="bg-sac-green/5 border border-sac-green/20 rounded-xl p-3 text-center">
                <p className="text-xs text-text-secondary mb-1">Your code (save this):</p>
                <p className="forensic-code text-xl tracking-widest">{generatedCode}</p>
                <p className="text-xs text-text-secondary mt-1">
                  This code is shown once and sent to your mobile number.
                </p>
              </div>
            )}
          </div>

          <Input
            label="Enter verification code"
            type="text"
            placeholder="XXXX-XXXX-XXXX"
            value={verificationCode}
            onChange={e => setVerificationCode(e.target.value.toUpperCase())}
            className="font-mono tracking-widest text-center text-lg"
            maxLength={14}
            required
          />

          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setStep('review')} className="flex-1">
              ← Back
            </Button>
            <Button type="submit" loading={loading} className="flex-1">
              Confirm booking
            </Button>
          </div>
        </form>
      )}

      {/* ── Step 4: Success ──────────────────────────────────────────────── */}
      {step === 'success' && (
        <div className="text-center animate-fade-in space-y-5">
          <div className="w-16 h-16 rounded-full bg-status-success/10 flex items-center justify-center mx-auto">
            <svg className="w-8 h-8 text-status-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>

          <div>
            <h2 className="text-xl font-bold text-text-primary">Booking confirmed!</h2>
            <p className="text-text-secondary text-sm mt-1">
              Landlord details are now unlocked. Scroll up to view them.
            </p>
          </div>

          <Alert variant="info" title="24-hour cooling-off period">
            You can request a full refund within 24 hours — no questions asked.
          </Alert>

          <div className="flex flex-col gap-3">
            <Button onClick={() => router.refresh()} className="w-full">
              View unlocked details
            </Button>
            <Button variant="ghost" onClick={() => router.push('/dashboard/student')} className="w-full">
              Go to my dashboard
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
