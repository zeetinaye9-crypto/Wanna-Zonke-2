import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { checkRefundEligibility } from '@/lib/platform'

export const dynamic = 'force-dynamic'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const reason = body.reason as 'landlord_cancel' | 'misrepresentation' | 'uninhabitable' | 'cooling_off' | undefined

  const booking = await prisma.booking.findUnique({
    where: { id: params.id },
    include: { property: { select: { id: true, status: true, landowner_id: true } } },
  }) as unknown as ({ id: string; student_id: string; property_id: string; booking_fee: number; status: string; refund_status: string | null; created_at: Date } & { property: { id: string; status: string; landowner_id: string } }) | null

  if (!booking) return NextResponse.json({ error: 'Booking not found.' }, { status: 404 })
  if (booking.student_id !== user.id) return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })

  if (booking.status !== 'CONFIRMED') {
    return NextResponse.json(
      { error: `Cannot refund a booking with status: ${booking.status}` },
      { status: 400 }
    )
  }

  if (booking.refund_status === 'PENDING' || booking.refund_status === 'APPROVED') {
    return NextResponse.json({ error: 'A refund request is already in progress.' }, { status: 409 })
  }

  // ── Apply refund eligibility logic (spec Section 4 Flow 2) ────────────────
  const eligibility = checkRefundEligibility(booking.created_at, reason)

  if (!eligibility.eligible) {
    return NextResponse.json(
      {
        error: 'Refund not available.',
        detail: eligibility.reason,
        refundType: eligibility.refundType,
      },
      { status: 422 }
    )
  }

  // ── Process refund ────────────────────────────────────────────────────────
  await prisma.$transaction(async (tx) => {
    // Update booking status
    await tx.booking.update({
      where: { id: booking.id },
      data: {
        refund_status: 'PENDING',
        status: 'REFUNDED',
      },
    })

    // Restore wallet balance
    await tx.studentProfile.update({
      where: { id: user.id },
      data: { wallet_balance: { increment: Number(booking.booking_fee) } },
    })

    // Free up the property
    await tx.property.update({
      where: { id: booking.property_id },
      data: { status: 'AVAILABLE' },
    })

    // Create refund transaction record
    await tx.transaction.create({
      data: {
        user_id:          user.id,
        transaction_type: 'REFUND',
        amount:           Number(booking.booking_fee),
        fee:              0,
        status:           'COMPLETED',
        forensic_id_code: `REFUND-${booking.id.slice(0, 8).toUpperCase()}`,
        payment_method:   'WALLET',
        metadata: {
          booking_id:    booking.id,
          refund_reason: reason ?? 'cooling_off',
          refund_type:   eligibility.refundType,
        },
      },
    })

    // Notify the student
    await tx.notification.create({
      data: {
        user_id:    user.id,
        type:       'PAYMENT_RECEIVED',
        title:      'Refund processed',
        message:    `$${Number(booking.booking_fee).toFixed(2)} has been refunded to your Shereni Wallet. ${eligibility.reason}`,
        action_url: '/dashboard/student/wallet',
      },
    })

    // If landlord-caused, apply penalty notification to admin
    if (reason === 'landlord_cancel' || reason === 'misrepresentation') {
      await tx.notification.create({
        data: {
          user_id:    booking.property.landowner_id,
          type:       'SYSTEM',
          title:      'Penalty applied to your account',
          message:    `A refund was issued to a student due to: ${reason}. This has been logged. Repeated violations may result in delisting.`,
          action_url: '/dashboard/landowner',
        },
      })
    }
  })

  return NextResponse.json({
    message: `Refund of $${Number(booking.booking_fee).toFixed(2)} processed to your Shereni Wallet.`,
    reason:  eligibility.reason,
  })
}
