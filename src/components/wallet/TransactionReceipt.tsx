'use client'

import { TX_META, TX_STATUS_CONFIG, PAYMENT_METHOD_LABELS, formatDateTime } from '@/lib/wallet'
import type { TransactionRowData } from '@/components/wallet/TransactionRow'

interface TransactionReceiptProps {
  tx: TransactionRowData & { code_verified_at: string | null }
}

export function TransactionReceipt({ tx }: TransactionReceiptProps) {
  const meta        = TX_META[tx.transaction_type] ?? TX_META['DEPOSIT']
  const statusCfg   = TX_STATUS_CONFIG[tx.status]  ?? { label: tx.status, variant: 'gray' as const }
  const methodLabel = tx.payment_method ? PAYMENT_METHOD_LABELS[tx.payment_method] : 'Shereni Wallet'
  const date        = new Date(tx.created_at)

  function handlePrint() { window.print() }

  async function handleShare() {
    const text =
      `Wanna Zonke — ${meta.label}\n` +
      `Amount: ${meta.amountPrefix}$${tx.amount.toFixed(2)}\n` +
      `Method: ${methodLabel}\n` +
      `Status: ${statusCfg.label}\n` +
      `Date: ${formatDateTime(date)}\n` +
      `Ref: ${tx.id.slice(0, 8).toUpperCase()}`

    if (navigator.share) {
      await navigator.share({ title: 'Wanna Zonke Receipt', text }).catch(() => null)
    } else {
      await navigator.clipboard.writeText(text).catch(() => null)
      alert('Receipt copied to clipboard')
    }
  }

  return (
    <>
      {/* Print styles — hide buttons, clean background */}
      <style>{`
        @media print {
          .receipt-actions { display: none !important; }
          body { background: white !important; }
        }
      `}</style>

      <div className="glass-card overflow-hidden max-w-sm mx-auto" id="receipt">
        {/* Header band */}
        <div className="gradient-hero px-5 py-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <div className="w-6 h-6 rounded bg-white/20 flex items-center justify-center">
              <span className="text-white font-bold text-xs">W</span>
            </div>
            <span className="text-white font-bold text-sm">Wanna Zonke</span>
          </div>
          <p className="text-white/60 text-[10px] uppercase tracking-widest">Shereni Wallet Receipt</p>
        </div>

        {/* Amount */}
        <div className="text-center px-5 py-5 border-b border-sac-green/8">
          <span className="text-4xl">{meta.icon}</span>
          <p className={`text-3xl font-extrabold tracking-tight mt-2 ${meta.colorClass}`}>
            {meta.amountPrefix}${tx.amount.toFixed(2)}
          </p>
          <p className="text-xs text-text-secondary mt-1">{meta.label}</p>
          <span className={`inline-flex items-center mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold
            ${statusCfg.variant === 'success' ? 'bg-status-success/10 text-status-success' :
              statusCfg.variant === 'gold'    ? 'bg-sac-gold/15 text-sac-green-800' :
              statusCfg.variant === 'error'   ? 'bg-status-error/10 text-status-error' :
                                                'bg-sac-green/8 text-text-secondary'}`}>
            {statusCfg.label}
          </span>
        </div>

        {/* Detail rows */}
        <div className="divide-y divide-sac-green/6">
          {[
            { label: 'Reference',  value: tx.id.slice(0, 8).toUpperCase() },
            { label: 'Date',       value: formatDateTime(date) },
            { label: 'Method',     value: methodLabel },
            { label: 'Platform fee', value: tx.fee > 0 ? `$${tx.fee.toFixed(2)}` : 'Free' },
            ...(tx.reference_id
              ? [{ label: 'External ref', value: tx.reference_id }]
              : []),
          ].map(row => (
            <div key={row.label} className="flex justify-between items-center px-5 py-2.5">
              <span className="text-xs text-text-secondary">{row.label}</span>
              <span className="text-xs font-semibold text-text-primary text-right max-w-[180px] truncate">
                {row.value}
              </span>
            </div>
          ))}
        </div>

        {/* Full transaction ID */}
        <div className="px-5 py-3 bg-sac-green/4 border-t border-sac-green/8">
          <p className="text-[10px] text-text-secondary mb-1">Transaction ID</p>
          <p className="font-mono text-[11px] text-text-primary break-all leading-relaxed">{tx.id}</p>
        </div>

        {/* Actions */}
        <div className="receipt-actions flex gap-2 px-5 py-4 border-t border-sac-green/8">
          <button
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl
                       border border-sac-green/20 text-xs font-semibold text-sac-green
                       hover:bg-sac-green/6 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5zm-3 0h.008v.008H15V10.5z" />
            </svg>
            Print
          </button>
          <button
            onClick={handleShare}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl
                       bg-sac-green text-white text-xs font-semibold
                       hover:bg-sac-green-800 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
            </svg>
            Share
          </button>
        </div>
      </div>
    </>
  )
}
