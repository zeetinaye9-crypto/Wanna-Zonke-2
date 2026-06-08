'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'

interface InquiryActionsProps {
  inquiryId:   string
  status:      string      // 'OPEN' | 'THRESHOLD_MET' | 'FULFILLED' | etc.
  deadlineIso: string      // ISO string
  targetPrice: number | null
}

interface HoldState {
  hasHold:    boolean
  holdId?:    string
  quantity?:  number
  holdAmount?: number
}

const TOAST_DURATION = 3500

export function InquiryActions({ inquiryId, status, deadlineIso, targetPrice }: InquiryActionsProps) {
  const router = useRouter()

  // ── Participation state ─────────────────────────────────────────────────────
  const [hold, setHold]           = useState<HoldState | null>(null)   // null = loading
  const [authError, setAuthError] = useState(false)

  // ── UI state ────────────────────────────────────────────────────────────────
  const [quantity, setQuantity]   = useState(1)
  const [joining, setJoining]     = useState(false)
  const [leaving, setLeaving]     = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [toast, setToast]         = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [inlineError, setInlineError] = useState<string | null>(null)

  // ── Deadline helpers ─────────────────────────────────────────────────────────
  const msToDeadline  = new Date(deadlineIso).getTime() - Date.now()
  const isExpired     = msToDeadline <= 0
  const within24h     = msToDeadline <= 24 * 3_600_000
  const isOpen        = status === 'OPEN' && !isExpired

  // ── Fetch hold status on mount ───────────────────────────────────────────────
  const fetchHold = useCallback(async () => {
    try {
      const res  = await fetch(`/api/inquiries/${inquiryId}/leave`)
      if (res.status === 401) { setAuthError(true); setHold({ hasHold: false }); return }
      const data = await res.json()
      setHold(data)
    } catch {
      setHold({ hasHold: false })
    }
  }, [inquiryId])

  useEffect(() => { fetchHold() }, [fetchHold])

  // ── Toast helper ─────────────────────────────────────────────────────────────
  function showToast(msg: string, type: 'success' | 'error') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), TOAST_DURATION)
  }

  // ── Join handler ─────────────────────────────────────────────────────────────
  async function handleJoin() {
    if (quantity < 1) { setInlineError('Quantity must be at least 1.'); return }
    setJoining(true)
    setInlineError(null)
    try {
      const res  = await fetch(`/api/inquiries/${inquiryId}/join`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ quantity }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (res.status === 402) {
          setInlineError('Insufficient wallet balance. Add funds to continue.')
        } else {
          setInlineError(data.error ?? 'Failed to join. Please try again.')
        }
        return
      }
      const held = (data.holdAmount as number).toFixed(2)
      showToast(`You've joined! Hold placed: $${held}`, 'success')
      await fetchHold()
      router.refresh()
    } catch {
      setInlineError('Network error. Please try again.')
    } finally {
      setJoining(false)
    }
  }

  // ── Leave handler ─────────────────────────────────────────────────────────────
  async function handleLeave() {
    setConfirmLeave(false)
    setLeaving(true)
    try {
      const res  = await fetch(`/api/inquiries/${inquiryId}/leave`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        showToast(data.error ?? 'Failed to leave.', 'error')
        return
      }
      showToast("You've left. Your hold has been released.", 'success')
      await fetchHold()
      router.refresh()
    } catch {
      showToast('Network error. Please try again.', 'error')
    } finally {
      setLeaving(false)
    }
  }

  // ── Computed hold amount for display ─────────────────────────────────────────
  const estimatedHold = targetPrice !== null ? (quantity * targetPrice).toFixed(2) : null

  // ── Render: loading ───────────────────────────────────────────────────────────
  if (hold === null) {
    return (
      <div className="glass-card p-5 animate-pulse">
        <div className="h-4 bg-sac-green/8 rounded w-40 mb-3" />
        <div className="h-10 bg-sac-green/8 rounded" />
      </div>
    )
  }

  // ── Render: not a student / not logged in ─────────────────────────────────────
  if (authError) {
    return (
      <div className="glass-card p-5 text-center">
        <p className="text-sm text-text-secondary mb-3">Sign in to join this inquiry.</p>
        <a href="/login" className="btn-primary text-sm px-5">Log in</a>
      </div>
    )
  }

  // ── Render: inquiry closed / expired ──────────────────────────────────────────
  if (!isOpen && !hold.hasHold) {
    return (
      <div className="glass-card p-5 text-center">
        <p className="text-sm text-text-secondary">This inquiry is no longer accepting participants.</p>
      </div>
    )
  }

  return (
    <>
      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full
                      text-sm font-semibold shadow-lg whitespace-nowrap
                      ${toast.type === 'success'
                        ? 'bg-sac-green text-white'
                        : 'bg-status-error text-white'}`}
        >
          {toast.msg}
        </div>
      )}

      {/* Already joined */}
      {hold.hasHold && (
        <div className="glass-card p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-status-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm font-bold text-status-success">You&#39;re in this inquiry</span>
            </div>
            <span className="text-sm text-text-secondary">
              Hold: <span className="font-semibold text-text-primary">${hold.holdAmount?.toFixed(2)}</span>
              {hold.quantity && hold.quantity > 1 && (
                <span className="ml-1 text-text-secondary">× {hold.quantity}</span>
              )}
            </span>
          </div>

          {/* Leave button — only visible if > 24h to deadline */}
          {!within24h && (
            <>
              {!confirmLeave ? (
                <button
                  onClick={() => setConfirmLeave(true)}
                  disabled={leaving}
                  className="w-full border-2 border-status-error/30 text-status-error rounded-xl
                             py-2.5 text-sm font-semibold hover:bg-status-error/6 transition-colors
                             disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Leave inquiry
                </button>
              ) : (
                <div className="rounded-xl border border-status-error/20 bg-status-error/4 p-4 space-y-3">
                  <p className="text-sm text-text-primary font-medium">
                    Are you sure? Your hold will be released and you&#39;ll lose your spot.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setConfirmLeave(false)}
                      className="flex-1 border border-sac-green/20 rounded-xl py-2 text-sm
                                 font-semibold text-text-secondary hover:bg-sac-green/4 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleLeave}
                      disabled={leaving}
                      className="flex-1 bg-status-error text-white rounded-xl py-2 text-sm
                                 font-semibold hover:bg-red-600 transition-colors
                                 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {leaving ? (
                        <>
                          <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                          </svg>
                          Leaving…
                        </>
                      ) : 'Yes, leave'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {within24h && (
            <p className="text-xs text-text-secondary italic">
              You cannot leave within 24 hours of the deadline.
            </p>
          )}
        </div>
      )}

      {/* Join form — only if open and student hasn't joined */}
      {isOpen && !hold.hasHold && (
        <div className="glass-card p-5 space-y-4">
          <p className="text-sm font-semibold text-text-primary">Join this inquiry</p>

          {/* Quantity input */}
          <div>
            <label className="label text-xs mb-1.5 block">Quantity</label>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={e => {
                setQuantity(Math.max(1, parseInt(e.target.value) || 1))
                setInlineError(null)
              }}
              className="input w-32"
            />
            {targetPrice !== null && (
              <p className="text-xs text-text-secondary mt-1.5">
                Hold amount: <span className="font-semibold text-text-primary">${estimatedHold}</span>
                <span className="ml-1">(deducted from wallet when threshold is met)</span>
              </p>
            )}
          </div>

          {inlineError && (
            <div className="rounded-xl bg-status-error/8 border border-status-error/20 px-4 py-3">
              <p className="text-sm text-status-error">{inlineError}</p>
            </div>
          )}

          <button
            onClick={handleJoin}
            disabled={joining}
            className="w-full bg-sac-green text-white rounded-xl py-3 text-sm font-bold
                       hover:bg-sac-green-800 transition-colors
                       disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {joining ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                Joining…
              </>
            ) : 'Join Inquiry'}
          </button>

          <p className="text-xs text-text-secondary">
            Joining places a hold on your wallet. Funds are only charged once the minimum
            threshold is reached. You can leave up to 24 hours before the deadline.
          </p>
        </div>
      )}
    </>
  )
}
