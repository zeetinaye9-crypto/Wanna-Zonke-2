import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/**
 * SECURITY-CRITICAL endpoint.
 * Returns full property details (address, GPS, landlord contact) ONLY when:
 *   1. User is authenticated
 *   2. User has a CONFIRMED booking on this property
 *
 * This is the server-side enforcement described in Section 8 of the spec.
 * The middleware and client overlay are UX — this is the actual gate.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  // Check if this user has a confirmed booking on this property
  const confirmedBooking = await prisma.booking.findFirst({
    where: {
      property_id: params.id,
      student_id: user.id,
      status: 'CONFIRMED',
    },
    select: {
      id: true,
      start_date: true,
      duration_months: true,
      booking_fee: true,
      landlord_details_revealed_at: true,
    },
  })

  // Admin can always see full details
  const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true } })
  const isAdmin = dbUser?.role === 'ADMIN'

  if (!confirmedBooking && !isAdmin) {
    return NextResponse.json(
      { error: 'Access denied. Pay the booking fee to unlock property details.' },
      { status: 403 }
    )
  }

  // Full property — all fields including sensitive ones
  const property = await prisma.property.findUnique({
    where: { id: params.id },
  })

  if (!property) {
    return NextResponse.json({ error: 'Property not found.' }, { status: 404 })
  }

  // Record the reveal timestamp if this is the first access
  if (confirmedBooking && !confirmedBooking.landlord_details_revealed_at) {
    await prisma.booking.update({
      where: { id: confirmedBooking.id },
      data: { landlord_details_revealed_at: new Date() },
    })
  }

  return NextResponse.json({
    data: {
      ...property,
      monthly_rent: Number(property.monthly_rent),
      gps_lat: Number(property.gps_lat),
      gps_lng: Number(property.gps_lng),
      booking: confirmedBooking,
    },
  })
}
