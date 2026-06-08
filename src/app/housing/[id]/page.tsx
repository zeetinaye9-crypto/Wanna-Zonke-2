import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import type { Metadata } from 'next'
import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { AMENITY_META, PROPERTY_TYPE_LABELS } from '@/lib/platform'
import { PhotoCarousel } from '@/components/property/PhotoCarousel'
import { LockedOverlay } from '@/components/property/LockedOverlay'
import { BookingPanel } from '@/components/property/BookingPanel'

interface PageProps { params: { id: string } }

// Fetch the property — ONLY public fields from DB
async function getProperty(id: string) {
  return prisma.property.findUnique({
    where: { id, verification_status: 'VERIFIED' },
    select: {
      id: true, title: true, description: true, property_type: true,
      monthly_rent: true, amenities: true, house_rules: true, photos: true,
      verified: true, status: true, seeking_investment: true, created_at: true,
      // SECURITY: address / gps / landlord contact intentionally excluded
    },
  })
}

// Check if the visiting student already has a confirmed booking on this property
async function getBookingStatus(propertyId: string, userId: string | null) {
  if (!userId) return null
  return prisma.booking.findFirst({
    where: { property_id: propertyId, student_id: userId, status: 'CONFIRMED' },
    select: { id: true },
  })
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const p = await getProperty(params.id)
  if (!p) return { title: 'Property not found — Wanna Zonke' }
  return {
    title: `${p.title} — Wanna Zonke`,
    description: p.description.slice(0, 160),
  }
}

export const dynamic = 'force-dynamic'

export default async function PropertyDetailPage({ params }: PageProps) {
  const property = await getProperty(params.id)
  if (!property) notFound()

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const dbUser = user
    ? await prisma.user.findUnique({ where: { id: user.id }, select: { role: true } })
    : null

  const isStudent  = dbUser?.role === 'STUDENT'
  const confirmedBooking = isStudent
    ? await getBookingStatus(params.id, user!.id)
    : null
  const isUnlocked = !!confirmedBooking

  const rent = Number(property.monthly_rent)
  const typeLabel = PROPERTY_TYPE_LABELS[property.property_type] ?? property.property_type

  return (
    <div className="min-h-screen gradient-page pb-24 lg:pb-8">
      {/* ── Hero / Photo Carousel ────────────────────────────────────────── */}
      <div className="max-w-4xl mx-auto px-0 sm:px-4 pt-0 sm:pt-6">
        <Suspense fallback={<div className="h-72 md:h-96 bg-sac-green/8 animate-pulse sm:rounded-2xl" />}>
          <PhotoCarousel photos={property.photos} title={property.title} variant="detail" />
        </Suspense>
      </div>

      <div className="max-w-4xl mx-auto px-4 md:px-6 mt-6">
        <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">

          {/* ── LEFT: Property info ────────────────────────────────────────── */}
          <div className="space-y-5">

            {/* Title row */}
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="badge badge-gray">{typeLabel}</span>
                {property.verified && (
                  <span className="badge badge-success">✓ Verified</span>
                )}
                {property.seeking_investment && (
                  <span className="badge badge-gold">📈 Investment opportunity</span>
                )}
                <span className={`badge ${property.status === 'AVAILABLE' ? 'badge-green' : 'badge-error'}`}>
                  {property.status === 'AVAILABLE' ? 'Available' : property.status.replace('_', ' ')}
                </span>
              </div>

              <h1 className="text-2xl md:text-3xl font-bold text-text-primary text-balance">
                {property.title}
              </h1>

              <div className="flex items-baseline gap-1 mt-2">
                <span className="text-3xl font-bold text-sac-green">${rent}</span>
                <span className="text-text-secondary">/month</span>
              </div>
            </div>

            {/* Description */}
            <div className="glass-card p-5">
              <h2 className="font-semibold text-text-primary mb-2 text-sm uppercase tracking-wide">
                About this property
              </h2>
              <p className="text-text-primary text-sm leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </div>

            {/* Amenities */}
            <div className="glass-card p-5">
              <h2 className="font-semibold text-text-primary mb-3 text-sm uppercase tracking-wide">
                What&#39;s included
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {property.amenities.map(key => {
                  const meta = AMENITY_META[key]
                  return meta ? (
                    <div key={key} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-sac-green/5">
                      <span className="text-xl" role="img" aria-label={meta.label}>{meta.icon}</span>
                      <span className="text-sm font-medium text-text-primary">{meta.label}</span>
                    </div>
                  ) : null
                })}
                {property.amenities.length === 0 && (
                  <p className="text-text-secondary text-sm col-span-full">No amenities listed.</p>
                )}
              </div>
            </div>

            {/* House rules */}
            {property.house_rules && (
              <div className="glass-card p-5">
                <h2 className="font-semibold text-text-primary mb-2 text-sm uppercase tracking-wide">
                  House rules
                </h2>
                <p className="text-text-primary text-sm leading-relaxed whitespace-pre-line">
                  {property.house_rules}
                </p>
              </div>
            )}

            {/* Locked overlay — address/GPS/landlord contact */}
            <div>
              <h2 className="font-semibold text-text-primary mb-3 text-sm uppercase tracking-wide">
                Location &amp; contact
              </h2>
              <LockedOverlay propertyId={property.id} isUnlocked={isUnlocked} />
            </div>
          </div>

          {/* ── RIGHT: Booking panel ───────────────────────────────────────── */}
          <div className="lg:sticky lg:top-6">
            <BookingPanel
              propertyId={property.id}
              propertyTitle={property.title}
              monthlyRent={rent}
              propertyStatus={property.status}
              isUnlocked={isUnlocked}
              userRole={dbUser?.role ?? null}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
