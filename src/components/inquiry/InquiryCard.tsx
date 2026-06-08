'use client'

import { useRouter } from 'next/navigation'
import { ProgressBar } from '@/components/inquiry/ProgressBar'
import { Badge } from '@/components/ui/Badge'

export interface InquiryCardData {
  id:               string
  title:            string
  type:             'COSMETICS' | 'GROOMING'
  targetPrice:      number | null
  quantity:         number | null
  threshold:        number
  participantsCount: number
  deadline:         string   // ISO string
  status:           string
  created_at?:      string   // ISO string — used for sort
}

interface InquiryCardProps {
  inquiry: InquiryCardData
}

// ── Status badge logic (mirrors DeadlineCountdown / detail page) ──────────────
function getStatusBadge(deadline: string): { label: string; variant: 'success' | 'gold' | 'error' } {
  const ms    = new Date(deadline).getTime() - Date.now()
  const hours = ms / 3_600_000
  if (ms <= 0)      return { label: 'Expired',      variant: 'error'   }
  if (hours <= 48)  return { label: 'Closing Soon', variant: 'gold'    }
  return               { label: 'Open',          variant: 'success' }
}

// ── Countdown label (same tier logic as DeadlineCountdown) ───────────────────
function timeLabel(deadline: string): string {
  const ms      = new Date(deadline).getTime() - Date.now()
  if (ms <= 0)              return 'Expired'
  const hours   = ms / 3_600_000
  const minutes = ms / 60_000
  if (hours < 1)            return `${Math.floor(minutes)}m left`
  if (hours < 24)           return `${Math.floor(hours)}h left`
  return `${Math.floor(hours / 24)}d left`
}

export function InquiryCard({ inquiry }: InquiryCardProps) {
  const router = useRouter()
  const status = getStatusBadge(inquiry.deadline)
  const time   = timeLabel(inquiry.deadline)
  const expired = time === 'Expired'
  const urgent  = !expired && time.endsWith('h left')

  const typeLabel = inquiry.type === 'COSMETICS' ? '💄 Cosmetics' : '✂️ Grooming'

  return (
    <article
      onClick={() => router.push(`/inquiries/${inquiry.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') router.push(`/inquiries/${inquiry.id}`) }}
      className="glass-card p-4 cursor-pointer hover:shadow-glass-panel hover:-translate-y-0.5
                 transition-all duration-150 focus-visible:ring-2 focus-visible:ring-sac-green/40
                 flex flex-col gap-3"
      aria-label={`View inquiry: ${inquiry.title}`}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
            <Badge variant="green" className="text-[10px]">{typeLabel}</Badge>
            <Badge variant={status.variant} className="text-[10px]">{status.label}</Badge>
          </div>
          <p className="text-sm font-semibold text-text-primary line-clamp-2 leading-snug">
            {inquiry.title}
          </p>
        </div>
        {inquiry.targetPrice !== null && (
          <p className="text-base font-extrabold text-sac-green shrink-0 leading-none mt-0.5">
            ${inquiry.targetPrice.toFixed(2)}
          </p>
        )}
      </div>

      {/* Quantity */}
      {inquiry.quantity !== null && (
        <p className="text-xs text-text-secondary">
          Qty per person: <span className="font-semibold text-text-primary">{inquiry.quantity}</span>
        </p>
      )}

      {/* Progress bar — compact h-2 */}
      <div>
        <ProgressBar
          current={inquiry.participantsCount}
          target={inquiry.threshold}
        />
      </div>

      {/* Footer: participants + time */}
      <div className="flex items-center justify-between pt-0.5">
        <p className="text-xs text-text-secondary">
          <span className="font-semibold text-text-primary">{inquiry.participantsCount}</span>
          /{inquiry.threshold} joined
        </p>
        <span className={`text-xs font-semibold ${
          expired ? 'text-status-error' :
          urgent  ? 'text-sac-gold'    :
                    'text-text-secondary'
        }`}>
          {time}
        </span>
      </div>
    </article>
  )
}
