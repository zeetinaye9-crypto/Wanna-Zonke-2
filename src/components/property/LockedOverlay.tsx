'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '@/components/auth/AuthProvider'

interface LockedOverlayProps {
  propertyId: string
  /** If true, skip the lock — student already paid for this property */
  isUnlocked?: boolean
}

interface FullDetails {
  address: string
  gps_lat: number
  gps_lng: number
  landlord_phone: string
  landlord_email: string | null
  booking: {
    id: string
    start_date: string
    duration_months: number
    booking_fee: number
  }
}

export function LockedOverlay({ propertyId, isUnlocked = false }: LockedOverlayProps) {
  const { user } = useAuth()
  const [details, setDetails] = useState<FullDetails | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchDetails = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/properties/${propertyId}/full-details`)
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Could not load details.')
      } else {
        setDetails(data.data)
      }
    } catch {
      setError('Network error. Please refresh.')
    } finally {
      setLoading(false)
    }
  }, [propertyId])

  // Auto-fetch if already unlocked (e.g. returning to detail page after booking)
  useEffect(() => {
    if (isUnlocked && user?.role === 'STUDENT') {
      fetchDetails()
    }
  }, [isUnlocked, user, fetchDetails])

  // ── Unlocked state: show full details ──────────────────────────────────────
  if (details) {
    return <UnlockedDetails details={details} />
  }

  // ── Locked state: blurred placeholder ─────────────────────────────────────
  return (
    <div className="relative rounded-2xl overflow-hidden border border-sac-green/10">
      {/* Blurred placeholder content */}
      <div className="blur-sm select-none pointer-events-none p-4 space-y-3 bg-sac-green/5" aria-hidden>
        <div className="flex gap-2 items-center">
          <span className="text-sac-green">📍</span>
          <span className="text-sm font-medium text-text-primary">
            ██████████ ████, ████████, Harare
          </span>
        </div>
        <div className="flex gap-2 items-center">
          <span className="text-sac-green">📞</span>
          <span className="text-sm text-text-secondary">+263 77█ ███ ████</span>
        </div>
        <div className="flex gap-2 items-center">
          <span className="text-sac-green">📧</span>
          <span className="text-sm text-text-secondary">████████@██████.com</span>
        </div>
        <div className="h-24 bg-sac-green/10 rounded-xl flex items-center justify-center">
          <span className="text-2xl">🗺️</span>
        </div>
      </div>

      {/* Overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-5
                      bg-white/70 backdrop-blur-[2px]">
        <div className="w-12 h-12 rounded-full bg-sac-green/10 flex items-center justify-center mb-3">
          <svg className="w-6 h-6 text-sac-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
          </svg>
        </div>
        <p className="font-semibold text-text-primary text-sm mb-1">
          Pay booking fee to unlock full details
        </p>
        <p className="text-xs text-text-secondary mb-4">
          Address, GPS location, and landlord contact revealed immediately after payment.
        </p>

        {!user ? (
          <Link href={`/login?redirect=/housing/${propertyId}`} className="btn-primary text-sm px-5">
            Sign in to book
          </Link>
        ) : user.role !== 'STUDENT' ? (
          <p className="text-xs text-text-secondary">Only students can book properties.</p>
        ) : (
          <Link href={`/housing/${propertyId}/book`} className="btn-primary text-sm px-5">
            Book this room
          </Link>
        )}

        {error && (
          <p className="mt-3 text-xs text-status-error">{error}</p>
        )}

        {loading && (
          <div className="mt-3 w-5 h-5 border-2 border-sac-green/30 border-t-sac-green rounded-full animate-spin" />
        )}
      </div>
    </div>
  )
}

// ── Unlocked details component ─────────────────────────────────────────────────
function UnlockedDetails({ details }: { details: FullDetails }) {
  const mapsUrl = `https://www.google.com/maps?q=${details.gps_lat},${details.gps_lng}`

  return (
    <div className="rounded-2xl border-2 border-status-success/20 bg-status-success/5 overflow-hidden animate-fade-in">
      {/* Unlock banner */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-status-success/10 border-b border-status-success/15">
        <svg className="w-4 h-4 text-status-success shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" />
        </svg>
        <p className="text-xs font-semibold text-status-success">
          ✓ Full details unlocked — booking confirmed
        </p>
      </div>

      <div className="p-4 space-y-3">
        {/* Address */}
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-sac-green/10 flex items-center justify-center shrink-0 mt-0.5">
            <span role="img" aria-label="Location">📍</span>
          </div>
          <div>
            <p className="text-xs text-text-secondary font-medium">Address</p>
            <p className="text-sm font-semibold text-text-primary">{details.address}</p>
          </div>
        </div>

        {/* Phone */}
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-sac-green/10 flex items-center justify-center shrink-0 mt-0.5">
            <span role="img" aria-label="Phone">📞</span>
          </div>
          <div>
            <p className="text-xs text-text-secondary font-medium">Landlord phone</p>
            <a
              href={`tel:${details.landlord_phone}`}
              className="text-sm font-semibold text-sac-green hover:underline"
            >
              {details.landlord_phone}
            </a>
          </div>
        </div>

        {/* Email */}
        {details.landlord_email && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-sac-green/10 flex items-center justify-center shrink-0 mt-0.5">
              <span role="img" aria-label="Email">📧</span>
            </div>
            <div>
              <p className="text-xs text-text-secondary font-medium">Landlord email</p>
              <a
                href={`mailto:${details.landlord_email}`}
                className="text-sm font-semibold text-sac-green hover:underline"
              >
                {details.landlord_email}
              </a>
            </div>
          </div>
        )}

        {/* GPS / Map link */}
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-sac-green/10 flex items-center justify-center shrink-0 mt-0.5">
            <span role="img" aria-label="Map">🗺️</span>
          </div>
          <div className="flex-1">
            <p className="text-xs text-text-secondary font-medium">GPS coordinates</p>
            <p className="text-sm text-text-primary font-mono text-xs">
              {details.gps_lat.toFixed(6)}, {details.gps_lng.toFixed(6)}
            </p>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-sac-green hover:underline font-semibold mt-1"
            >
              Open in Google Maps →
            </a>
          </div>
        </div>

        {/* Booking summary */}
        <div className="pt-3 border-t border-status-success/15">
          <p className="text-xs text-text-secondary font-medium mb-2">Your booking</p>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-white/60 rounded-xl p-2">
              <p className="text-xs text-text-secondary">Move in</p>
              <p className="text-sm font-bold text-text-primary">
                {new Date(details.booking.start_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
              </p>
            </div>
            <div className="bg-white/60 rounded-xl p-2">
              <p className="text-xs text-text-secondary">Duration</p>
              <p className="text-sm font-bold text-text-primary">{details.booking.duration_months}mo</p>
            </div>
            <div className="bg-white/60 rounded-xl p-2">
              <p className="text-xs text-text-secondary">Fee paid</p>
              <p className="text-sm font-bold text-sac-green">${Number(details.booking.booking_fee).toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
