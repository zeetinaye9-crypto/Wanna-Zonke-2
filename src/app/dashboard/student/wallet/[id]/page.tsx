import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'
import { Badge } from '@/components/ui/Badge'
import {
  TX_META,
  TX_STATUS_CONFIG,
  PAYMENT_METHOD_LABELS,
  formatDateTime,
  formatDate,
} from '@/lib/wallet'

export const metadata: Metadata = { title: 'Transaction Detail' }
export const dynamic = 'force-dynamic'

interface PageProps { params: { id: string } }

// ── Detail row helper ─────────────────────────────────────────────────────────
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-sac-green/8 last:border-0">
      <span className="text-sm text-text-secondary shrink-0 w-36">{label}</span>
      <span className="text-sm font-medium text-text-primary text-right break-all">{children}</span>
    </div>
  )
}

export default async function TransactionDetailPage({ params }: PageProps) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const tx = await prisma.transaction.findUnique({ where: { id: params.id } })
  if (!tx) notFound()
  if (tx.user_id !== user.id) redirect('/dashboard/student/wallet')

  const meta         = TX_META[tx.transaction_type]        ?? TX_META['DEPOSIT']
  const statusConfig = TX_STATUS_CONFIG[tx.status]         ?? { label: tx.status, variant: 'gray' as const }
  const amount       = typeof tx.amount === 'number' ? tx.amount : (tx.amount as unknown as { toNumber(): number }).toNumber()
  const fee          = typeof tx.fee    === 'number' ? tx.fee    : (tx.fee    as unknown as { toNumber(): number }).toNumber()
  const total        = amount + fee
  const methodLabel  = tx.payment_method ? PAYMENT_METHOD_LABELS[tx.payment_method] : null

  // Mask forensic code — show first 4 chars only, rest as asterisks
  const maskedCode = tx.forensic_id_code
    ? `${tx.forensic_id_code.slice(0, 4)}-****-****`
    : null

  // Parse metadata safely
  const meta_json = tx.metadata as Record<string, unknown> | null

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-lg mx-auto">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/dashboard/student/wallet"
          className="text-text-secondary hover:text-text-primary transition-colors"
          aria-label="Back to wallet"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <h1 className="text-xl font-bold text-text-primary">Transaction detail</h1>
      </div>

      {/* ── Amount hero ─────────────────────────────────────────────────────── */}
      <div className="glass-card p-6 mb-4 text-center">
        <div className={`w-14 h-14 rounded-2xl ${meta.bgClass} flex items-center justify-center mx-auto mb-4`}>
          <span className="text-2xl">{meta.icon}</span>
        </div>
        <p className="text-xs text-text-secondary font-medium uppercase tracking-wide mb-1">
          {meta.label}
        </p>
        <p className={`text-4xl font-extrabold tracking-tight mb-2 ${meta.colorClass}`}>
          {meta.amountPrefix}${amount.toFixed(2)}
        </p>
        <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
        <p className="text-xs text-text-secondary mt-3">
          {formatDateTime(tx.created_at)}
        </p>
      </div>

      {/* ── Detail rows ─────────────────────────────────────────────────────── */}
      <div className="glass-card overflow-hidden mb-4">
        <div className="px-4 py-3 border-b border-sac-green/8 bg-sac-green/4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
            Transaction details
          </p>
        </div>
        <div className="px-4">
          <Row label="Transaction ID">
            <span className="font-mono text-xs">{tx.id}</span>
          </Row>

          <Row label="Type">{meta.label}</Row>

          <Row label="Amount">{meta.amountPrefix}${amount.toFixed(2)}</Row>

          {fee > 0 && (
            <Row label="Platform fee">
              ${fee.toFixed(2)}
            </Row>
          )}

          {fee > 0 && (
            <Row label="Total charged">
              ${total.toFixed(2)}
            </Row>
          )}

          <Row label="Status">
            <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
          </Row>

          {methodLabel && (
            <Row label="Payment method">{methodLabel}</Row>
          )}

          {tx.reference_id && (
            <Row label="Reference">
              <span className="font-mono text-xs">{tx.reference_id}</span>
            </Row>
          )}

          <Row label="Date">{formatDate(tx.created_at)}</Row>
          <Row label="Time">
            {tx.created_at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </Row>
        </div>
      </div>

      {/* ── Security section ─────────────────────────────────────────────────── */}
      <div className="glass-card overflow-hidden mb-4">
        <div className="px-4 py-3 border-b border-sac-green/8 bg-sac-green/4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
            Security &amp; verification
          </p>
        </div>
        <div className="px-4">
          <Row label="Forensic ID">
            {maskedCode ? (
              <span className="font-mono text-xs tracking-widest text-sac-green">
                {maskedCode}
              </span>
            ) : (
              <span className="text-text-secondary italic">Not generated</span>
            )}
          </Row>
          <Row label="Code verified">
            {tx.code_verified_at ? (
              <span className="text-status-success font-semibold">
                ✓ {formatDateTime(tx.code_verified_at)}
              </span>
            ) : (
              <span className="text-text-secondary">Not yet verified</span>
            )}
          </Row>
        </div>
      </div>

      {/* ── Metadata (context-specific) ──────────────────────────────────────── */}
      {meta_json && Object.keys(meta_json).length > 0 && (
        <div className="glass-card overflow-hidden mb-4">
          <div className="px-4 py-3 border-b border-sac-green/8 bg-sac-green/4">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
              Additional info
            </p>
          </div>
          <div className="px-4">
            {meta_json.tier !== undefined && (
              <Row label="Verification tier">
                {`Tier ${meta_json.tier} — ${
                  meta_json.tier === 1 ? 'Code only' :
                  meta_json.tier === 2 ? 'Code + confirm screen' :
                  'Code + confirm + PIN'
                }`}
              </Row>
            )}
            {Boolean(meta_json.booking_id) && (
              <Row label="Booking">
                <Link href="/dashboard/student/bookings" className="text-sac-green font-semibold hover:underline">
                  View booking →
                </Link>
              </Row>
            )}
            {Boolean(meta_json.proposal_id) && (
              <Row label="Investment">
                <Link href="/dashboard/investor" className="text-sac-green font-semibold hover:underline">
                  View investment →
                </Link>
              </Row>
            )}
            {Boolean(meta_json.paynow_poll_url) && (
              <Row label="Paynow reference">
                <span className="font-mono text-xs text-text-secondary">Available</span>
              </Row>
            )}
          </div>
        </div>
      )}

      {/* ── Actions ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3">
        <Link
          href="/dashboard/student/wallet"
          className="btn-secondary text-sm w-full flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to wallet
        </Link>

        {/* Dispute link — only for completed, non-refunded transactions */}
        {tx.status === 'COMPLETED' && tx.transaction_type !== 'REFUND' && (
          <Link
            href={`/dashboard/student/disputes/new?transaction=${tx.id}`}
            className="btn-ghost text-sm w-full text-status-error hover:bg-status-error/8 flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            Report an issue with this transaction
          </Link>
        )}
      </div>
    </div>
  )
}
