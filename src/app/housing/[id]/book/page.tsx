import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { BookingForm } from '@/components/booking/BookingForm'
import { calculateBookingFee, DEFAULT_SETTINGS } from '@/lib/platform'

interface PageProps { params: { id: string } }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const property = await prisma.property.findUnique({
    where: { id: params.id },
    select: { title: true },
  })
  return { title: property ? `Book: ${property.title}` : 'Book Room' }
}

export const dynamic = 'force-dynamic'

export default async function BookingPage({ params }: PageProps) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Must be logged in
  if (!user) redirect(`/login?redirect=/housing/${params.id}/book`)

  // Must be a student
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true },
  })
  if (dbUser?.role !== 'STUDENT') redirect(`/housing/${params.id}`)

  // Load property (public fields only)
  const property = await prisma.property.findUnique({
    where: { id: params.id, verification_status: 'VERIFIED' },
    select: {
      id: true, title: true, property_type: true,
      monthly_rent: true, photos: true, status: true, amenities: true,
    },
  })
  if (!property) notFound()

  // If property is unavailable, back to detail
  if (property.status !== 'AVAILABLE') redirect(`/housing/${params.id}`)

  // If student already confirmed this booking, redirect to detail (details are unlocked there)
  const existing = await prisma.booking.findFirst({
    where: { property_id: params.id, student_id: user.id, status: 'CONFIRMED' },
  })
  if (existing) redirect(`/housing/${params.id}`)

  // Fetch student wallet balance for display + insufficient-funds check
  const studentProfile = await prisma.studentProfile.findUnique({
    where: { id: user.id },
    select: { wallet_balance: true },
  })
  const walletBalance = studentProfile
    ? (typeof studentProfile.wallet_balance === 'number'
        ? studentProfile.wallet_balance
        : (studentProfile.wallet_balance as unknown as { toNumber(): number }).toNumber())
    : 0

  const { fee, base, discountApplied, discountPct } = calculateBookingFee(DEFAULT_SETTINGS)
  const insufficientFunds = walletBalance < fee

  return (
    <div className="min-h-screen gradient-page pb-12">
      {/* Header */}
      <div className="gradient-hero px-4 pt-12 pb-20 md:px-8">
        <div className="max-w-2xl mx-auto">
          <Link
            href={`/housing/${params.id}`}
            className="inline-flex items-center gap-1.5 text-white/70 hover:text-white text-sm mb-6 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to property
          </Link>
          <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Book this room</h1>
          <p className="text-white/70 text-sm line-clamp-1">{property.title}</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 -mt-10">
        <div className="grid md:grid-cols-[1fr_280px] gap-5 items-start">

          {/* Main booking form */}
          <div className="glass-panel rounded-2xl p-6">
            <BookingForm
              propertyId={property.id}
              propertyTitle={property.title}
              monthlyRent={Number(property.monthly_rent)}
              walletBalance={walletBalance}
            />
          </div>

          {/* Sidebar: property summary + fee info */}
          <div className="space-y-4">
            {/* Wallet balance */}
            <div className={`glass-card p-4 ${insufficientFunds ? 'border-status-error/30 bg-status-error/4' : 'border-status-success/20 bg-status-success/4'}`}>
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2">
                Shereni Wallet
              </p>
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-xl font-bold ${insufficientFunds ? 'text-status-error' : 'text-status-success'}`}>
                    ${walletBalance.toFixed(2)}
                  </p>
                  <p className="text-xs text-text-secondary mt-0.5">Available balance</p>
                </div>
                {insufficientFunds ? (
                  <span className="badge badge-error text-xs">Insufficient</span>
                ) : (
                  <span className="badge badge-success text-xs">✓ Sufficient</span>
                )}
              </div>
              {insufficientFunds && (
                <div className="mt-3 pt-3 border-t border-status-error/15">
                  <p className="text-xs text-status-error mb-2">
                    You need ${(fee - walletBalance).toFixed(2)} more to pay the booking fee.
                  </p>
                  <Link
                    href="/dashboard/student/wallet?tab=history"
                    className="text-xs font-semibold text-sac-green hover:underline flex items-center gap-1"
                  >
                    Add funds to wallet →
                  </Link>
                </div>
              )}
            </div>
            {/* Property summary */}
            <div className="glass-card p-4">
              <div className="flex items-center gap-3 mb-3 pb-3 border-b border-sac-green/10">
                <div className="w-12 h-12 rounded-xl bg-sac-green/8 flex items-center justify-center text-xl shrink-0">
                  🏠
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-text-primary text-sm line-clamp-2">{property.title}</p>
                  <p className="text-xs text-text-secondary mt-0.5">
                    ${Number(property.monthly_rent).toFixed(0)}/month
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {property.amenities.slice(0, 4).map(a => (
                  <span key={a} className="text-[10px] bg-sac-green/8 text-sac-green px-2 py-0.5 rounded-full font-medium capitalize">
                    {a}
                  </span>
                ))}
              </div>
            </div>

            {/* Fee breakdown */}
            <div className="glass-card p-4 space-y-2">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">
                Booking fee
              </p>
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Platform fee</span>
                <span className="font-medium">${base.toFixed(2)}</span>
              </div>
              {discountApplied > 0 && (
                <div className="flex justify-between text-sm text-status-success">
                  <span>Discount ({discountPct}%)</span>
                  <span>−${discountApplied.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold border-t border-sac-green/10 pt-2">
                <span>Total</span>
                <span className="text-sac-green">${fee.toFixed(2)}</span>
              </div>
              <p className="text-[10px] text-text-secondary pt-1">
                One-time platform fee. Monthly rent paid directly to the landlord.
              </p>
            </div>

            {/* Refund policy */}
            <div className="glass-card p-4">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2">
                Refund policy
              </p>
              <ul className="space-y-1.5 text-xs text-text-secondary">
                <li className="flex gap-2">
                  <span className="text-status-success shrink-0">✓</span>
                  Full refund within 24 hours
                </li>
                <li className="flex gap-2">
                  <span className="text-status-success shrink-0">✓</span>
                  Full refund if landlord cancels
                </li>
                <li className="flex gap-2">
                  <span className="text-status-success shrink-0">✓</span>
                  Full refund if property misrepresented
                </li>
                <li className="flex gap-2">
                  <span className="text-status-error shrink-0">✗</span>
                  Non-refundable after 24 hours
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
