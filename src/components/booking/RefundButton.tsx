'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useRouter } from 'next/navigation'

interface RefundButtonProps {
  bookingId: string
  fee: number
}

export function RefundButton({ bookingId, fee }: RefundButtonProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<string>('cooling_off')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleRefund() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/bookings/${bookingId}/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Refund failed. Please try again.')
        return
      }
      router.refresh()
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-2 text-xs text-status-error font-semibold hover:underline"
      >
        Request refund →
      </button>
    )
  }

  return (
    <div className="mt-3 space-y-3 pt-3 border-t border-status-success/15">
      <div>
        <p className="text-xs font-semibold text-text-primary mb-1.5">Reason for refund</p>
        <select
          value={reason}
          onChange={e => setReason(e.target.value)}
          className="w-full text-xs border border-sac-green/20 rounded-lg p-2 bg-white/70 outline-none focus:border-sac-green"
        >
          <option value="cooling_off">Cooling-off (within 24 hours)</option>
          <option value="landlord_cancel">Landlord cancelled</option>
          <option value="misrepresentation">Property misrepresented</option>
          <option value="uninhabitable">Uninhabitable on move-in</option>
        </select>
      </div>
      {error && <p className="text-xs text-status-error">{error}</p>}
      <div className="flex gap-2">
        <button onClick={() => setOpen(false)} className="text-xs text-text-secondary hover:underline flex-1">
          Cancel
        </button>
        <Button onClick={handleRefund} loading={loading} size="sm" variant="danger" className="flex-1 text-xs">
          Confirm refund ${fee.toFixed(2)}
        </Button>
      </div>
    </div>
  )
}
