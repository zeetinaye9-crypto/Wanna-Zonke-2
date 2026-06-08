import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { calculateBookingFee, validateDuration, DEFAULT_SETTINGS } from '@/lib/platform'
import { generateForensicCode, hashForensicCode } from '@/lib/forensic'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const student = await prisma.studentProfile.findUnique({ where: { id: user.id } })
  if (!student) return NextResponse.json({ error: 'Student profile required.' }, { status: 403 })

  const body = await request.json()
  const { property_id, start_date, duration_months } = body

  // ── Validate duration (Flow 2: max 12 months) ──────────────────────────────
  const durationCheck = validateDuration(Number(duration_months))
  if (!durationCheck.valid) {
    return NextResponse.json({ error: durationCheck.message }, { status: 400 })
  }

  if (!start_date || new Date(start_date) < new Date()) {
    return NextResponse.json({ error: 'Start date must be in the future.' }, { status: 400 })
  }

  // ── Race condition: check property is still available ─────────────────────
  // Use a transaction to atomically check + reserve (prevents double booking)
  try {
    const result = await prisma.$transaction(async (tx) => {
      const property = await tx.property.findUnique({
        where: { id: property_id },
        select: { id: true, status: true, verification_status: true, monthly_rent: true },
      })

      if (!property || property.verification_status !== 'VERIFIED') {
        throw new Error('PROPERTY_NOT_FOUND')
      }

      // Edge case: property snatched between page load and booking attempt
      if (property.status !== 'AVAILABLE') {
        throw new Error('PROPERTY_UNAVAILABLE')
      }

      // Check student doesn't already have an active booking on this property
      const existingBooking = await tx.booking.findFirst({
        where: {
          property_id,
          student_id: user.id,
          status: { in: ['PENDING_PAYMENT', 'CONFIRMED'] },
        },
      })
      if (existingBooking) throw new Error('ALREADY_BOOKED')

      // ── Calculate fee ────────────────────────────────────────────────────
      const { fee } = calculateBookingFee(DEFAULT_SETTINGS)

      // ── Generate forensic code ───────────────────────────────────────────
      const plainCode = generateForensicCode()
      const hashedCode = await hashForensicCode(plainCode)

      // ── Create PENDING_PAYMENT booking ───────────────────────────────────
      const booking = await tx.booking.create({
        data: {
          student_id:            user.id,
          property_id,
          start_date:            new Date(start_date),
          duration_months:       Number(duration_months),
          booking_fee:           fee,
          status:                'PENDING_PAYMENT',
          verification_code_used: hashedCode,
        },
      })

      // Mark property as taken to block concurrent bookers
      await tx.property.update({
        where: { id: property_id },
        data: { status: 'BOOKED' },
      })

      // Create notification
      await tx.notification.create({
        data: {
          user_id:    user.id,
          type:       'CODE_GENERATED',
          title:      'Your verification code is ready',
          message:    `Use code ${plainCode} to confirm your booking payment.`,
          action_url: `/dashboard/student/wallet/verification-center`,
        },
      })

      return { booking, plainCode, fee }
    })

    return NextResponse.json({
      data: {
        booking_id:        result.booking.id,
        booking_fee:       result.fee,
        verification_code: result.plainCode,   // Shown once — not stored plain
        status:            'PENDING_PAYMENT',
      },
    }, { status: 201 })

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : ''

    if (msg === 'PROPERTY_UNAVAILABLE') {
      return NextResponse.json(
        { error: 'This room is no longer available. It may have just been booked by another student.' },
        { status: 409 }
      )
    }
    if (msg === 'PROPERTY_NOT_FOUND') {
      return NextResponse.json({ error: 'This property is no longer available.' }, { status: 404 })
    }
    if (msg === 'ALREADY_BOOKED') {
      return NextResponse.json({ error: 'You already have an active booking on this property.' }, { status: 409 })
    }

    console.error('Booking error:', error)
    return NextResponse.json({ error: 'Failed to create booking. Please try again.' }, { status: 500 })
  }
}

export async function GET() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const bookings = await prisma.booking.findMany({
    where: { student_id: user.id },
    include: {
      property: {
        select: {
          id: true, title: true, property_type: true,
          monthly_rent: true, photos: true, status: true,
        },
      },
    },
    orderBy: { created_at: 'desc' },
  })

  return NextResponse.json({ data: bookings })
}
