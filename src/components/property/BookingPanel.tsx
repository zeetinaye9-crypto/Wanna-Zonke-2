'use client'

import Link from 'next/link'
import { BookingForm } from '@/components/booking/BookingForm'
import type { UserRole } from '@prisma/client'

interface BookingPanelProps {
  propertyId: string
  propertyTitle: string
  monthlyRent: number
  propertyStatus: string
  isUnlocked: boolean
  userRole: UserRole | null
  /** Passed through to BookingForm for the insufficient-funds guard */
  walletBalance?: number
}

export function BookingPanel({
  propertyId,
  propertyTitle,
  monthlyRent,
  propertyStatus,
  isUnlocked,
  userRole,
  walletBalance = 0,
}: BookingPanelProps) {
  // Already booked by this student
  if (isUnlocked) {
    return (
      <div className="glass-panel rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-full bg-status-success/10 flex items-center justify-center">
            <svg className="w-4 h-4 text-status-success" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <p className="font-semibold text-status-success text-sm">You&#39;ve booked this room</p>
        </div>
        <p className="text-xs text-text-secondary mb-4">
          Landlord details and address are visible in the panel below.
        </p>
        <div className="flex flex-col gap-2">
          <Link href="/dashboard/student/bookings" className="btn-secondary text-sm w-full text-center">
            View my bookings
          </Link>
          <Link href="/dashboard/student/bookings" className="btn-ghost text-sm w-full text-center text-status-error">
            Request refund
          </Link>
        </div>
      </div>
    )
  }

  // Property unavailable
  if (propertyStatus !== 'AVAILABLE') {
    return (
      <div className="glass-panel rounded-2xl p-5 text-center">
        <div className="w-12 h-12 rounded-full bg-status-error/10 flex items-center justify-center mx-auto mb-3">
          <svg className="w-6 h-6 text-status-error" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
          </svg>
        </div>
        <p className="font-semibold text-text-primary mb-1">
          {propertyStatus === 'BOOKED' ? 'This room is booked' : 'Not available'}
        </p>
        <p className="text-xs text-text-secondary mb-4">
          {propertyStatus === 'BOOKED'
            ? 'Another student has already secured this room.'
            : 'This property is currently unavailable.'}
        </p>
        <Link href="/housing" className="btn-primary text-sm w-full text-center">
          Browse available rooms
        </Link>
      </div>
    )
  }

  // Guest (not logged in)
  if (!userRole) {
    return (
      <div className="glass-panel rounded-2xl p-5">
        <div className="text-center mb-5">
          <p className="text-2xl font-bold text-sac-green mb-1">${monthlyRent}<span className="text-sm font-normal text-text-secondary">/mo</span></p>
          <p className="text-xs text-text-secondary">Sign in to book this room</p>
        </div>
        <div className="flex flex-col gap-3">
          <Link href={`/login?redirect=/housing/${propertyId}`} className="btn-primary w-full text-center">
            Sign in to book
          </Link>
          <Link href="/signup" className="btn-secondary w-full text-center text-sm">
            Create account
          </Link>
        </div>
        <p className="text-xs text-text-secondary text-center mt-4">
          Address and landlord contact revealed after booking fee payment.
        </p>
      </div>
    )
  }

  // Non-student roles
  if (userRole !== 'STUDENT') {
    return (
      <div className="glass-panel rounded-2xl p-5 text-center">
        <p className="text-sm text-text-secondary">
          Only students can book properties on Wanna Zonke.
        </p>
      </div>
    )
  }

  // Student — show full booking form
  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="flex items-baseline gap-1 mb-5 pb-4 border-b border-sac-green/10">
        <span className="text-2xl font-bold text-sac-green">${monthlyRent}</span>
        <span className="text-text-secondary text-sm">/month</span>
        <span className="ml-auto text-xs text-text-secondary">Booking fee: from $7</span>
      </div>
      <BookingForm
        propertyId={propertyId}
        propertyTitle={propertyTitle}
        monthlyRent={monthlyRent}
        walletBalance={walletBalance}
      />
    </div>
  )
}
