'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Badge'

const SERVICE_CATEGORIES = [
  'Hair',
  'Makeup',
  'Braiding',
  'Barbering',
  'Nails',
  'Skincare',
  'Massage',
  'Other',
] as const

type ServiceCategory = typeof SERVICE_CATEGORIES[number]

interface ProviderApplicationFormProps {
  /** Called after successful submission */
  onSuccess?: () => void
}

export function ProviderApplicationForm({ onSuccess }: ProviderApplicationFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [category, setCategory]       = useState<ServiceCategory | ''>('')
  const [experience, setExperience]   = useState('')
  const [fileNames, setFileNames]     = useState<string[]>([])
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([])

  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const [success, setSuccess]   = useState(false)

  // ── Mock file upload ────────────────────────────────────────────────────────
  // Replace this function body with real upload logic (e.g. Supabase Storage)
  // when the upload endpoint is ready.
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return

    const names = files.map(f => f.name)
    setFileNames(names)

    // TODO: replace with real upload call:
    // const urls = await Promise.all(files.map(f => uploadToStorage(f)))
    const mockUrls = files.map(f =>
      `https://placeholder-upload.supabase.co/storage/v1/object/public/docs/${encodeURIComponent(f.name)}`
    )
    console.log('[ProviderApplicationForm] mock upload:', mockUrls)
    setUploadedUrls(mockUrls)
  }

  // ── Submit ──────────────────────────────────────────────────────────────────
  async function handleSubmit() {
    setError(null)

    if (!category) { setError('Please select a service category.'); return }
    if (experience.trim().length < 10) { setError('Please describe your experience (at least 10 characters).'); return }

    setLoading(true)
    try {
      const res = await fetch('/api/providers/apply', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceCategory:      category,
          experienceDetails:    experience.trim(),
          documentationUploads: uploadedUrls,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (res.status === 402) {
          setError('Insufficient wallet balance. Add funds to continue.')
        } else {
          setError(data.error ?? 'Submission failed. Please try again.')
        }
        return
      }

      setSuccess(true)
      onSuccess?.()
    } catch {
      setError('Network error. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }

  // ── Success state ───────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="text-center py-4 space-y-4">
        <div className="w-14 h-14 rounded-full bg-status-success/10 flex items-center justify-center mx-auto">
          <svg className="w-7 h-7 text-status-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <p className="font-bold text-text-primary text-lg">Application submitted!</p>
          <p className="text-sm text-text-secondary mt-1">
            Track your status on your dashboard.
          </p>
        </div>
        <div className="glass-card p-4 text-left space-y-2">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">What happens next</p>
          {[
            'An admin will review your application within 2 business days.',
            'You\'ll be scheduled for a practical skills assessment.',
            'Pass the assessment → 75% of your registration fee is refunded.',
          ].map((step, i) => (
            <div key={i} className="flex items-start gap-2.5 text-sm text-text-secondary">
              <span className="w-5 h-5 rounded-full bg-sac-green text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-px">
                {i + 1}
              </span>
              {step}
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── Form ────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">

      {/* Fee banner */}
      <div className="flex items-start gap-3 bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3">
        <svg className="w-4 h-4 text-yellow-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
        <p className="text-sm text-yellow-800 font-medium">
          Registration fee: <span className="font-bold">$10</span>
          <span className="font-normal"> (refundable 75% if you pass)</span>
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* Service category */}
      <div>
        <label className="label text-xs mb-1.5 block">
          Service category <span className="text-status-error">*</span>
        </label>
        <select
          value={category}
          onChange={e => { setCategory(e.target.value as ServiceCategory); setError(null) }}
          className="input"
        >
          <option value="">Select a category…</option>
          {SERVICE_CATEGORIES.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Experience details */}
      <div>
        <label className="label text-xs mb-1.5 block">
          Experience details <span className="text-status-error">*</span>
        </label>
        <textarea
          value={experience}
          onChange={e => { setExperience(e.target.value); setError(null) }}
          placeholder="Describe your experience, training, certifications, and how long you've been offering this service…"
          className="input min-h-[100px] resize-y"
          maxLength={1000}
        />
        <p className="text-xs text-text-secondary mt-1 text-right">
          {experience.length}/1000
        </p>
      </div>

      {/* Documentation upload */}
      <div>
        <label className="label text-xs mb-1.5 block">
          Supporting documents
          <span className="text-text-secondary font-normal ml-1">(optional — certificates, photos)</span>
        </label>
        <div
          className="border-2 border-dashed border-sac-green/20 rounded-xl p-5 text-center
                     cursor-pointer hover:border-sac-green/40 hover:bg-sac-green/4 transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <svg className="w-8 h-8 text-sac-green/30 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
          <p className="text-sm text-text-secondary">
            {fileNames.length > 0
              ? fileNames.join(', ')
              : 'Click to upload certificates or portfolio photos'}
          </p>
          <p className="text-xs text-text-secondary mt-1">PDF, JPG, PNG — max 5 files</p>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png"
          className="sr-only"
          onChange={handleFileChange}
        />
      </div>

      {/* Submit */}
      <Button
        onClick={handleSubmit}
        loading={loading}
        disabled={!category || experience.trim().length < 10}
        className="w-full"
      >
        Submit application — $10 fee
      </Button>

      <p className="text-xs text-text-secondary text-center">
        By submitting you agree to the{' '}
        <a href="/terms/providers" className="text-sac-green hover:underline">
          Provider Terms of Service
        </a>
      </p>
    </div>
  )
}
