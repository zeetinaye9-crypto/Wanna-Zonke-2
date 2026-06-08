'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Input, Select } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Badge'
import { AMENITY_META, PROPERTY_TYPE_LABELS } from '@/lib/platform'

const PROPERTY_TYPES = Object.entries(PROPERTY_TYPE_LABELS)
const AMENITY_OPTIONS = Object.entries(AMENITY_META)

type Step = 'basics' | 'details' | 'location' | 'photos' | 'review'

interface FormData {
  title: string
  description: string
  property_type: string
  monthly_rent: string
  amenities: string[]
  house_rules: string
  address: string
  gps_lat: string
  gps_lng: string
  landlord_phone: string
  landlord_email: string
  photos: string[]
  seeking_investment: boolean
}

const EMPTY: FormData = {
  title: '', description: '', property_type: 'APARTMENT', monthly_rent: '',
  amenities: [], house_rules: '', address: '', gps_lat: '', gps_lng: '',
  landlord_phone: '+263 ', landlord_email: '',
  photos: ['', '', ''],
  seeking_investment: false,
}

const STEPS: Step[] = ['basics', 'details', 'location', 'photos', 'review']
const STEP_LABELS = ['Basics', 'Details', 'Location', 'Photos', 'Review']

export default function NewPropertyPage() {
  const router = useRouter()
  const [step, setStep]     = useState<Step>('basics')
  const [form, setForm]     = useState<FormData>(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<keyof FormData | 'global', string>>>({})
  const [loading, setLoading] = useState(false)

  const stepIdx = STEPS.indexOf(step)

  const set = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm(f => ({ ...f, [key]: value }))
    setErrors(e => ({ ...e, [key]: undefined }))
  }, [])

  const toggleAmenity = (key: string) =>
    set('amenities', form.amenities.includes(key)
      ? form.amenities.filter(a => a !== key)
      : [...form.amenities, key])

  // ── Validation per step ────────────────────────────────────────────────────
  function validate(s: Step): boolean {
    const e: typeof errors = {}
    if (s === 'basics') {
      if (form.title.trim().length < 5) e.title = 'Title must be at least 5 characters.'
      if (!form.property_type) e.property_type = 'Please select a property type.'
      if (!form.monthly_rent || isNaN(Number(form.monthly_rent)) || Number(form.monthly_rent) <= 0)
        e.monthly_rent = 'Please enter a valid monthly rent in USD.'
    }
    if (s === 'details') {
      if (form.description.trim().length < 20)
        e.description = 'Description must be at least 20 characters.'
    }
    if (s === 'location') {
      if (!form.address.trim()) e.address = 'Address is required.'
      if (!form.landlord_phone.match(/^\+263\s?\d{2}\s?\d{3}\s?\d{4}$/))
        e.landlord_phone = 'Format: +263 XX XXX XXXX'
      if (form.gps_lat && isNaN(Number(form.gps_lat))) e.gps_lat = 'Invalid latitude.'
      if (form.gps_lng && isNaN(Number(form.gps_lng))) e.gps_lng = 'Invalid longitude.'
    }
    if (s === 'photos') {
      const validPhotos = form.photos.filter(p => p.trim().length > 0)
      if (validPhotos.length < 3) e.photos = 'At least 3 photo URLs are required.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function next() {
    if (!validate(step)) return
    const nextIdx = stepIdx + 1
    if (nextIdx < STEPS.length) setStep(STEPS[nextIdx])
  }

  function back() {
    const prevIdx = stepIdx - 1
    if (prevIdx >= 0) setStep(STEPS[prevIdx])
  }

  // ── GPS: use browser geolocation ─────────────────────────────────────────
  function getLocation() {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(pos => {
      set('gps_lat', String(pos.coords.latitude.toFixed(6)))
      set('gps_lng', String(pos.coords.longitude.toFixed(6)))
    })
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  async function handleSubmit() {
    if (!validate('photos')) return
    setLoading(true)
    setErrors({})

    try {
      const validPhotos = form.photos.filter(p => p.trim().length > 0)
      const res = await fetch('/api/properties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          monthly_rent: Number(form.monthly_rent),
          gps_lat: form.gps_lat ? Number(form.gps_lat) : -17.8292,
          gps_lng: form.gps_lng ? Number(form.gps_lng) : 31.0522,
          photos: validPhotos,
          amenities: form.amenities,
          landlord_email: form.landlord_email || null,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setErrors({ global: data.error ?? 'Failed to create property.' })
        return
      }

      router.push(`/dashboard/landowner?created=${data.data.id}`)
    } catch {
      setErrors({ global: 'Network error. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary mb-4 transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to properties
        </button>
        <h1 className="text-2xl font-bold text-text-primary">List a new property</h1>
        <p className="text-text-secondary text-sm mt-1">Your listing will be reviewed by our team before going live.</p>
      </div>

      {/* Step progress */}
      <div className="flex items-center gap-1 mb-8">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-1 flex-1">
            <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold shrink-0 transition-all
              ${i < stepIdx ? 'bg-status-success text-white' : i === stepIdx ? 'bg-sac-green text-white shadow-green-glow' : 'bg-sac-green/10 text-text-secondary'}`}>
              {i < stepIdx ? '✓' : i + 1}
            </div>
            <span className={`text-xs hidden md:block truncate ${i === stepIdx ? 'text-text-primary font-semibold' : 'text-text-secondary'}`}>
              {STEP_LABELS[i]}
            </span>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-px mx-1 ${i < stepIdx ? 'bg-status-success' : 'bg-sac-green/15'}`} />
            )}
          </div>
        ))}
      </div>

      {errors.global && <Alert variant="error" className="mb-5">{errors.global}</Alert>}

      <div className="glass-panel rounded-2xl p-6 space-y-5">

        {/* ── Step 1: Basics ──────────────────────────────────────────────── */}
        {step === 'basics' && (
          <div className="space-y-5 animate-fade-in">
            <h2 className="font-semibold text-text-primary">Basic information</h2>

            <Input
              label="Property title"
              placeholder="Modern Bachelor Flat — 5 mins from UZ"
              value={form.title}
              onChange={e => set('title', e.target.value)}
              error={errors.title}
              hint="Make it descriptive — students search by title"
              required
            />

            <Select
              label="Property type"
              value={form.property_type}
              onChange={e => set('property_type', e.target.value)}
              error={errors.property_type}
              required
            >
              {PROPERTY_TYPES.map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </Select>

            <Input
              label="Monthly rent (USD)"
              type="number"
              placeholder="120"
              min="1"
              value={form.monthly_rent}
              onChange={e => set('monthly_rent', e.target.value)}
              error={errors.monthly_rent}
              hint="Rent paid directly to you by the student — not through the platform"
              required
            />

            <div>
              <p className="label">Looking for investment?</p>
              <label className="flex items-center gap-3 cursor-pointer group">
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.seeking_investment}
                  onClick={() => set('seeking_investment', !form.seeking_investment)}
                  className={`relative w-11 h-6 rounded-full transition-all ${form.seeking_investment ? 'bg-sac-green' : 'bg-sac-green/20'}`}
                >
                  <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.seeking_investment ? 'translate-x-5' : ''}`} />
                </button>
                <span className="text-sm text-text-primary">
                  Yes — list as an investment opportunity for investors
                </span>
              </label>
            </div>
          </div>
        )}

        {/* ── Step 2: Description & amenities ─────────────────────────────── */}
        {step === 'details' && (
          <div className="space-y-5 animate-fade-in">
            <h2 className="font-semibold text-text-primary">Description & amenities</h2>

            <div>
              <label className="label" htmlFor="description">
                Property description <span className="text-status-error">*</span>
              </label>
              <textarea
                id="description"
                rows={5}
                placeholder="Describe the property — size, features, what makes it great for students..."
                value={form.description}
                onChange={e => set('description', e.target.value)}
                className={`input resize-none ${errors.description ? 'input-error' : ''}`}
              />
              {errors.description && <p className="mt-1.5 text-xs text-status-error">{errors.description}</p>}
              <p className="mt-1 text-xs text-text-secondary">{form.description.length} chars (min 20)</p>
            </div>

            <div>
              <p className="label">Amenities included</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {AMENITY_OPTIONS.map(([key, meta]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleAmenity(key)}
                    className={`flex items-center gap-2 p-3 rounded-xl border-2 text-sm transition-all text-left
                      ${form.amenities.includes(key)
                        ? 'border-sac-green bg-sac-green/8 text-sac-green font-medium'
                        : 'border-sac-green/10 bg-white/50 text-text-primary hover:border-sac-green/30'}`}
                  >
                    <span className="text-lg shrink-0">{meta.icon}</span>
                    <span>{meta.label}</span>
                    {form.amenities.includes(key) && (
                      <svg className="w-3.5 h-3.5 ml-auto shrink-0 text-sac-green" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label" htmlFor="house_rules">House rules (optional)</label>
              <textarea
                id="house_rules"
                rows={3}
                placeholder="No parties after 10pm. No pets. Visitors must sign in."
                value={form.house_rules}
                onChange={e => set('house_rules', e.target.value)}
                className="input resize-none"
              />
            </div>
          </div>
        )}

        {/* ── Step 3: Location & contact ────────────────────────────────── */}
        {step === 'location' && (
          <div className="space-y-5 animate-fade-in">
            <h2 className="font-semibold text-text-primary">Location & contact</h2>

            <Alert variant="info">
              This information is kept private — only revealed to students who pay the booking fee.
            </Alert>

            <Input
              label="Full address"
              placeholder="14 Borrowdale Road, Avondale, Harare"
              value={form.address}
              onChange={e => set('address', e.target.value)}
              error={errors.address}
              required
            />

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <p className="label !mb-0">GPS coordinates (optional)</p>
                <button
                  type="button"
                  onClick={getLocation}
                  className="text-xs text-sac-green hover:underline flex items-center gap-1"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                  </svg>
                  Use my location
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  placeholder="Latitude e.g. -17.7881"
                  type="number"
                  step="any"
                  value={form.gps_lat}
                  onChange={e => set('gps_lat', e.target.value)}
                  error={errors.gps_lat}
                />
                <Input
                  placeholder="Longitude e.g. 31.0531"
                  type="number"
                  step="any"
                  value={form.gps_lng}
                  onChange={e => set('gps_lng', e.target.value)}
                  error={errors.gps_lng}
                />
              </div>
              <p className="text-xs text-text-secondary mt-1">Helps students see you on the map after booking.</p>
            </div>

            <Input
              label="Your contact phone number"
              type="tel"
              placeholder="+263 77 123 4567"
              value={form.landlord_phone}
              onChange={e => set('landlord_phone', e.target.value)}
              error={errors.landlord_phone}
              hint="Shared only after booking fee is paid"
              required
            />

            <Input
              label="Your contact email (optional)"
              type="email"
              placeholder="you@example.com"
              value={form.landlord_email}
              onChange={e => set('landlord_email', e.target.value)}
            />
          </div>
        )}

        {/* ── Step 4: Photos ────────────────────────────────────────────── */}
        {step === 'photos' && (
          <div className="space-y-5 animate-fade-in">
            <h2 className="font-semibold text-text-primary">Property photos</h2>
            <p className="text-sm text-text-secondary">
              Paste Supabase Storage URLs for your photos. You need at least 3.
              The first photo will be the cover image.
            </p>

            {errors.photos && <Alert variant="error">{errors.photos}</Alert>}

            {form.photos.map((url, i) => (
              <div key={i}>
                <Input
                  label={i === 0 ? 'Cover photo URL (required)' : i < 3 ? `Photo ${i + 1} URL (required)` : `Photo ${i + 1} URL (optional)`}
                  placeholder="https://your-project.supabase.co/storage/v1/object/public/properties/..."
                  value={url}
                  onChange={e => {
                    const photos = [...form.photos]
                    photos[i] = e.target.value
                    set('photos', photos)
                  }}
                  required={i < 3}
                />
                {url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={url}
                    alt={`Preview ${i + 1}`}
                    className="mt-2 h-24 w-full object-cover rounded-xl border border-sac-green/10"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                  />
                )}
              </div>
            ))}

            {form.photos.length < 8 && (
              <button
                type="button"
                onClick={() => set('photos', [...form.photos, ''])}
                className="w-full py-2.5 border-2 border-dashed border-sac-green/20 rounded-xl text-sm text-text-secondary hover:border-sac-green/40 hover:text-sac-green transition-all"
              >
                + Add another photo
              </button>
            )}

            <Alert variant="info">
              <strong>Tip:</strong> Upload photos to Supabase Storage first via your project dashboard,
              then paste the public URLs here.
            </Alert>
          </div>
        )}

        {/* ── Step 5: Review ────────────────────────────────────────────── */}
        {step === 'review' && (
          <div className="space-y-4 animate-fade-in">
            <h2 className="font-semibold text-text-primary">Review your listing</h2>

            <div className="space-y-3">
              {[
                { label: 'Title',        value: form.title },
                { label: 'Type',         value: PROPERTY_TYPE_LABELS[form.property_type] },
                { label: 'Monthly rent', value: `$${form.monthly_rent}/month` },
                { label: 'Address',      value: form.address },
                { label: 'Phone',        value: form.landlord_phone },
                { label: 'Amenities',    value: form.amenities.map(a => AMENITY_META[a]?.label ?? a).join(', ') || 'None' },
                { label: 'Photos',       value: `${form.photos.filter(p => p).length} uploaded` },
                { label: 'Investment',   value: form.seeking_investment ? 'Yes — listed as investment opportunity' : 'No' },
              ].map(row => (
                <div key={row.label} className="flex gap-3 py-2 border-b border-sac-green/8 last:border-0">
                  <span className="text-xs text-text-secondary w-28 shrink-0 pt-0.5">{row.label}</span>
                  <span className="text-sm text-text-primary font-medium">{row.value || '—'}</span>
                </div>
              ))}
            </div>

            <Alert variant="warning" title="Pending review">
              Your listing will be submitted for admin verification before going live.
              We review listings within 24 hours.
            </Alert>
          </div>
        )}

        {/* Navigation */}
        <div className={`flex gap-3 pt-4 border-t border-sac-green/10 ${step === 'basics' ? 'justify-end' : 'justify-between'}`}>
          {step !== 'basics' && (
            <Button variant="secondary" onClick={back} className="flex-1 md:flex-none md:w-32">
              ← Back
            </Button>
          )}
          {step === 'review' ? (
            <Button onClick={handleSubmit} loading={loading} className="flex-1">
              Submit listing
            </Button>
          ) : (
            <Button onClick={next} className="flex-1 md:flex-none md:w-40">
              Continue →
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
