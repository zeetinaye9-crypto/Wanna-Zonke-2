import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import prisma from '@/lib/prisma'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/inquiry/ProgressBar'
import { DeadlineCountdown } from '@/components/inquiry/DeadlineCountdown'
import { InquiryActions } from '@/components/inquiry/InquiryActions'
import { PartialChoiceButtons } from '@/components/inquiry/PartialChoiceButtons'

export const dynamic = 'force-dynamic'

interface PageProps { params: { id: string } }

// ── Status badge — covers all InquiryStatus values ───────────────────────────
function getStatusBadge(
  status: string,
  deadline: Date,
  partialDeadline: Date | null,
): { label: string; variant: 'success' | 'gold' | 'error' | 'gray' | 'green' } {
  const msToDeadline = deadline.getTime() - Date.now()

  if (status === 'FULFILLED') return { label: 'Funded',        variant: 'success' }
  if (status === 'FAILED')    return { label: 'Expired',        variant: 'error'   }
  if (status === 'CANCELLED') return { label: 'Cancelled',      variant: 'gray'    }
  if (status === 'THRESHOLD_MET') return { label: 'Threshold Met', variant: 'success' }

  if (status === 'PARTIALLY_MET') {
    const msToPartial = partialDeadline ? partialDeadline.getTime() - Date.now() : -1
    if (msToPartial > 0) return { label: 'Partial — Choose within 48h', variant: 'gold'    }
    return                       { label: 'Partial — Expired',           variant: 'gray'    }
  }

  // OPEN
  if (msToDeadline <= 0)     return { label: 'Expired',      variant: 'error' }
  if (msToDeadline <= 48 * 3_600_000) return { label: 'Closing Soon', variant: 'gold' }
  return                              { label: 'Open',          variant: 'success' }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const inquiry = await prisma.collectiveInquiry.findUnique({
    where:  { id: params.id },
    select: { title: true },
  })
  return { title: inquiry ? `${inquiry.title} — Inquiry` : 'Inquiry not found' }
}

export default async function InquiryDetailPage({ params }: PageProps) {
  const raw = await prisma.collectiveInquiry.findUnique({
    where: { id: params.id },
    select: {
      id:                      true,
      title:                   true,
      description:             true,
      inquiry_type:            true,
      product_service_details: true,
      threshold_participants:  true,
      current_participants:    true,
      deadline:                true,
      partial_deadline:        true,
      status:                  true,
      created_at:              true,
      creator: {
        select: { full_name: true },
      },
    },
  })

  if (!raw) notFound()

  const inquiry = raw as unknown as typeof raw & { creator: { full_name: string } }

  const statusBadge = getStatusBadge(
    inquiry.status,
    inquiry.deadline,
    inquiry.partial_deadline ?? null,
  )

  // Parse target price + quantity from JSON metadata
  const details = inquiry.product_service_details as Record<string, unknown> | null
  const targetPrice: number | null =
    typeof details?.target_price_usd === 'number' ? details.target_price_usd : null
  const qtyPerPerson: number | null =
    typeof details?.quantity_per_person === 'number' ? details.quantity_per_person : null

  const typeLabel  = inquiry.inquiry_type === 'COSMETICS' ? '💄 Cosmetics' : '✂️ Grooming'
  const deadlineIso = inquiry.deadline.toISOString()

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-2xl mx-auto">

      {/* Back */}
      <Link
        href="/inquiries"
        className="inline-flex items-center gap-1.5 text-sm text-text-secondary
                   hover:text-text-primary transition-colors mb-6"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        All inquiries
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <Badge variant="green">{typeLabel}</Badge>
            <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
          </div>
          <h1 className="text-2xl font-extrabold text-text-primary leading-snug tracking-tight">
            {inquiry.title}
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Created by {inquiry.creator.full_name}
          </p>
        </div>
      </div>

      {/* Progress card */}
      <div className="glass-card p-5 mb-4">
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
            Participation
          </p>
          <DeadlineCountdown deadline={deadlineIso} />
        </div>
        <ProgressBar
          current={inquiry.current_participants}
          target={inquiry.threshold_participants}
        />
        <p className="text-xs text-text-secondary mt-3">
          Deadline:{' '}
          <span className="font-semibold text-text-primary">
            {inquiry.deadline.toLocaleDateString('en-GB', {
              day: 'numeric', month: 'short', year: 'numeric',
              hour: '2-digit', minute: '2-digit',
            })}
          </span>
        </p>
      </div>

      {/* Key details grid */}
      <div className="glass-card overflow-hidden mb-4">
        <div className="px-4 py-3 bg-sac-green/4 border-b border-sac-green/8">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
            Inquiry details
          </p>
        </div>
        <div className="divide-y divide-sac-green/8">
          {targetPrice !== null && (
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-sm text-text-secondary">Target price</span>
              <span className="text-sm font-bold text-sac-green">
                ${targetPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          )}
          {qtyPerPerson !== null && (
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-sm text-text-secondary">Quantity per person</span>
              <span className="text-sm font-semibold text-text-primary">{qtyPerPerson}</span>
            </div>
          )}
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm text-text-secondary">Min. participants</span>
            <span className="text-sm font-semibold text-text-primary">
              {inquiry.threshold_participants}
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm text-text-secondary">Current participants</span>
            <span className="text-sm font-semibold text-text-primary">
              {inquiry.current_participants}
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm text-text-secondary">Type</span>
            <span className="text-sm font-semibold text-text-primary">{typeLabel}</span>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="glass-card p-5 mb-4">
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">
          Description
        </p>
        <p className="text-sm text-text-primary leading-relaxed whitespace-pre-line">
          {inquiry.description}
        </p>
      </div>

      {/* Join / Leave actions */}
      <InquiryActions
        inquiryId={inquiry.id}
        status={inquiry.status}
        deadlineIso={deadlineIso}
        targetPrice={targetPrice}
      />

      {/* Partial-choice decision panel — shown server-side for PARTIALLY_MET inquiries */}
      {inquiry.status === 'PARTIALLY_MET' &&
       inquiry.partial_deadline !== null &&
       inquiry.partial_deadline > new Date() && (
        <PartialChoiceButtons
          inquiryId={inquiry.id}
          holdAmount={targetPrice ?? 0}
          discountPercent={Math.floor((inquiry.current_participants / inquiry.threshold_participants) * 100)}
        />
      )}

    </div>
  )
}
