'use client'

import { useState, useId } from 'react'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Badge'

// ── Types ─────────────────────────────────────────────────────────────────────
type InquiryType = 'COSMETICS' | 'GROOMING'

interface FormState {
  type:        InquiryType
  productName: string
  description: string
  quantity:    string
  targetPrice: string
  deadline:    string
}

interface CreatedInquiry {
  id:         string
  title:      string
  type:       InquiryType
  threshold:  number
  invite_code: string
  invite_url:  string
  deadline:    string
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function minDeadline(): string {
  // 48 h from now, rounded to nearest minute
  const d = new Date(Date.now() + 48 * 3_600_000)
  d.setSeconds(0, 0)
  return d.toISOString().slice(0, 16)   // "YYYY-MM-DDTHH:MM" — matches datetime-local
}

function maxDeadline(): string {
  const d = new Date(Date.now() + 30 * 86_400_000)
  d.setSeconds(0, 0)
  return d.toISOString().slice(0, 16)
}

function deadlineWarning(value: string): string | null {
  if (!value) return null
  const picked  = new Date(value).getTime()
  const now     = Date.now()
  const diffHrs = (picked - now) / 3_600_000
  if (diffHrs < 48)   return 'Deadline must be at least 48 hours from now.'
  if (diffHrs > 720)  return 'Deadline cannot exceed 30 days from now.'
  return null
}

const TYPE_OPTIONS: { value: InquiryType; emoji: string; label: string; sub: string }[] = [
  { value: 'COSMETICS', emoji: '💄', label: 'Cosmetics',       sub: 'Group buy for beauty & hair products' },
  { value: 'GROOMING',  emoji: '✂️', label: 'Grooming service', sub: 'Book a verified provider as a group'  },
]

// ── Component ─────────────────────────────────────────────────────────────────
interface CreateInquiryFormProps {
  /** Called after successful creation — useful for closing a parent modal */
  onCreated?: (_inquiry: CreatedInquiry) => void
}

export function CreateInquiryForm({ onCreated }: CreateInquiryFormProps) {
  const uid = useId()

  const [form, setForm] = useState<FormState>({
    type:        'COSMETICS',
    productName: '',
    description: '',
    quantity:    '',
    targetPrice: '',
    deadline:    '',
  })
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const [created, setCreated]   = useState<CreatedInquiry | null>(null)
  const [copied, setCopied]     = useState(false)

  const dlWarning = deadlineWarning(form.deadline)

  function set(key: keyof FormState, value: string) {
    setForm(prev => ({ ...prev, [key]: value }))
    setError(null)
  }

  async function handleSubmit() {
    // Client-side pre-checks
    if (!form.productName.trim()) { setError('Product / service name is required.'); return }
    if (!form.description.trim()) { setError('Description is required.'); return }
    if (!form.quantity || Number(form.quantity) < 1) { setError('Enter a valid quantity.'); return }
    if (!form.targetPrice || Number(form.targetPrice) < 0.01) { setError('Enter a valid target price.'); return }
    if (!form.deadline) { setError('Deadline is required.'); return }
    if (dlWarning) { setError(dlWarning); return }

    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/inquiries', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type:        form.type,
          productName: form.productName.trim(),
          description: form.description.trim(),
          quantity:    parseInt(form.quantity),
          targetPrice: parseFloat(form.targetPrice),
          deadline:    new Date(form.deadline).toISOString(),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Failed to create inquiry. Please try again.')
        return
      }
      setCreated(data.data)
      onCreated?.(data.data)
    } catch {
      setError('Network error. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }

  async function copyLink() {
    if (!created) return
    try {
      await navigator.clipboard.writeText(created.invite_url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // Fallback: select the text
    }
  }

  // ── Success state ──────────────────────────────────────────────────────────
  if (created) {
    const deadline = new Date(created.deadline).toLocaleDateString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric',
    })
    return (
      <div className="space-y-4">
        {/* Success hero */}
        <div className="text-center py-2">
          <div className="w-14 h-14 rounded-full bg-status-success/10 flex items-center justify-center mx-auto mb-3">
            <svg className="w-7 h-7 text-status-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-lg font-bold text-text-primary">Inquiry created!</p>
          <p className="text-sm text-text-secondary mt-1">
            Share the invite link to reach the {created.threshold}-person threshold.
          </p>
        </div>

        {/* Inquiry details */}
        <div className="glass-card overflow-hidden">
          <div className="px-4 py-3 bg-sac-green/4 border-b border-sac-green/8">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
              {created.type === 'COSMETICS' ? '💄 Cosmetics' : '✂️ Grooming'} · {created.title}
            </p>
          </div>
          <div className="divide-y divide-sac-green/8">
            {[
              { label: 'Min. participants', value: `${created.threshold} people` },
              { label: 'Deadline', value: deadline },
              { label: 'Status', value: 'Open for participants' },
            ].map(r => (
              <div key={r.label} className="flex justify-between px-4 py-2.5">
                <span className="text-sm text-text-secondary">{r.label}</span>
                <span className="text-sm font-semibold text-text-primary">{r.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Invite link */}
        <div>
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2">
            Invite link
          </p>
          <div className="flex items-center gap-2 bg-sac-green/4 border border-sac-green/15 rounded-xl px-3 py-2.5">
            <p className="flex-1 text-xs font-mono text-sac-green truncate select-all">
              {created.invite_url}
            </p>
            <button
              onClick={copyLink}
              className="shrink-0 flex items-center gap-1.5 text-xs font-semibold text-sac-green
                         hover:bg-sac-green/10 px-2 py-1 rounded-lg transition-colors"
            >
              {copied ? (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
                  </svg>
                  Copy
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-text-secondary mt-1.5">
            Share this link with other students. Once {created.threshold} people join, the order is locked in.
          </p>
        </div>

        {/* Start another */}
        <button
          onClick={() => { setCreated(null); setForm({ type: 'COSMETICS', productName: '', description: '', quantity: '', targetPrice: '', deadline: '' }) }}
          className="btn-ghost text-sm w-full text-text-secondary hover:text-text-primary"
        >
          Create another inquiry
        </button>
      </div>
    )
  }

  // ── Form ───────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {error && <Alert variant="error">{error}</Alert>}

      {/* Type selector */}
      <div>
        <p className="label text-xs mb-2 block">Inquiry type</p>
        <div className="grid grid-cols-2 gap-2">
          {TYPE_OPTIONS.map(opt => (
            <label
              key={opt.value}
              className={`flex flex-col gap-1 p-3 rounded-xl border-2 cursor-pointer transition-all
                ${form.type === opt.value
                  ? 'border-sac-green bg-sac-green/6'
                  : 'border-sac-green/12 bg-white/50 hover:border-sac-green/30'}`}
            >
              <input
                type="radio"
                name={`${uid}-type`}
                value={opt.value}
                checked={form.type === opt.value}
                onChange={() => set('type', opt.value)}
                className="sr-only"
              />
              <span className="text-xl">{opt.emoji}</span>
              <span className="text-sm font-semibold text-text-primary">{opt.label}</span>
              <span className="text-xs text-text-secondary leading-tight">{opt.sub}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Product / service name */}
      <div>
        <label htmlFor={`${uid}-name`} className="label text-xs mb-1.5 block">
          {form.type === 'COSMETICS' ? 'Product name' : 'Service name'}
          <span className="text-status-error ml-0.5">*</span>
        </label>
        <input
          id={`${uid}-name`}
          type="text"
          value={form.productName}
          onChange={e => set('productName', e.target.value)}
          placeholder={form.type === 'COSMETICS' ? 'e.g. Brazilian Keratin Treatment' : 'e.g. Knotless Braids'}
          className="input"
          maxLength={120}
        />
      </div>

      {/* Description */}
      <div>
        <label htmlFor={`${uid}-desc`} className="label text-xs mb-1.5 block">
          Description
          <span className="text-status-error ml-0.5">*</span>
        </label>
        <textarea
          id={`${uid}-desc`}
          value={form.description}
          onChange={e => set('description', e.target.value)}
          placeholder={form.type === 'COSMETICS'
            ? 'Brand, size, variant, any specific requirements…'
            : 'Style preferences, location, any special requirements…'}
          className="input min-h-[80px] resize-y"
          maxLength={500}
        />
        <p className="text-xs text-text-secondary mt-1 text-right">
          {form.description.length}/500
        </p>
      </div>

      {/* Quantity + target price — two columns */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${uid}-qty`} className="label text-xs mb-1.5 block">
            Qty per person
            <span className="text-status-error ml-0.5">*</span>
          </label>
          <input
            id={`${uid}-qty`}
            type="number"
            min="1"
            step="1"
            value={form.quantity}
            onChange={e => set('quantity', e.target.value)}
            placeholder="1"
            className="input"
          />
        </div>
        <div>
          <label htmlFor={`${uid}-price`} className="label text-xs mb-1.5 block">
            Target price (USD)
            <span className="text-status-error ml-0.5">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary font-semibold">$</span>
            <input
              id={`${uid}-price`}
              type="number"
              min="0.01"
              step="0.01"
              value={form.targetPrice}
              onChange={e => set('targetPrice', e.target.value)}
              placeholder="0.00"
              className="input pl-7"
            />
          </div>
        </div>
      </div>

      {/* Deadline */}
      <div>
        <label htmlFor={`${uid}-deadline`} className="label text-xs mb-1.5 block">
          Deadline
          <span className="text-status-error ml-0.5">*</span>
          <span className="text-text-secondary font-normal ml-1">(min 48h · max 30 days)</span>
        </label>
        <input
          id={`${uid}-deadline`}
          type="datetime-local"
          value={form.deadline}
          min={minDeadline()}
          max={maxDeadline()}
          onChange={e => set('deadline', e.target.value)}
          className={`input ${dlWarning ? 'border-status-error focus:border-status-error' : ''}`}
        />
        {dlWarning && (
          <p className="text-xs text-status-error mt-1.5 flex items-center gap-1">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            {dlWarning}
          </p>
        )}
        {form.deadline && !dlWarning && (
          <p className="text-xs text-status-success mt-1.5 flex items-center gap-1">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Deadline is valid
          </p>
        )}
      </div>

      {/* Threshold info */}
      <div className="bg-sac-green/6 rounded-xl p-3 text-xs text-sac-green flex items-start gap-2">
        <svg className="w-4 h-4 shrink-0 mt-px" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
        </svg>
        <span>
          Platform minimum:{' '}
          <strong>{form.type === 'COSMETICS' ? '20' : '5'} participants</strong>{' '}
          for {form.type === 'COSMETICS' ? 'cosmetics orders' : 'grooming bookings'}.
          The order is locked in once the threshold is reached.
        </span>
      </div>

      <Button
        onClick={handleSubmit}
        loading={loading}
        disabled={!!dlWarning}
        className="w-full"
      >
        Create inquiry
      </Button>
    </div>
  )
}
