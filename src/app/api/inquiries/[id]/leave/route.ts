import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'
import { releaseHold } from '@/lib/holds'

export const dynamic = 'force-dynamic'

interface RouteContext { params: { id: string } }

// ── GET — check if current student has a pending hold ────────────────────────
// Used by InquiryActions client component on mount.
export async function GET(_request: NextRequest, { params }: RouteContext) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ hasHold: false })

  const participation = await prisma.inquiryParticipant.findUnique({
    where: {
      inquiry_id_student_id: { inquiry_id: params.id, student_id: user.id },
    },
    select: {
      id:               true,
      quantity:         true,
      committed_amount: true,
      status:           true,
    },
  })

  if (!participation || participation.status !== 'JOINED') {
    return NextResponse.json({ hasHold: false })
  }

  const amount = typeof participation.committed_amount === 'number'
    ? participation.committed_amount
    : (participation.committed_amount as unknown as { toNumber(): number }).toNumber()

  return NextResponse.json({
    hasHold:   true,
    holdId:    participation.id,
    quantity:  participation.quantity,
    holdAmount: amount,
  })
}

// ── POST — leave the inquiry and release the hold ────────────────────────────
export async function POST(_request: NextRequest, { params }: RouteContext) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // ── Load inquiry ────────────────────────────────────────────────────────────
  const inquiry = await prisma.collectiveInquiry.findUnique({
    where:  { id: params.id },
    select: { id: true, deadline: true, status: true, current_participants: true },
  })

  if (!inquiry) return NextResponse.json({ error: 'Inquiry not found.' }, { status: 404 })

  // ── 24-hour lock check ──────────────────────────────────────────────────────
  const msToDeadline = inquiry.deadline.getTime() - Date.now()
  if (msToDeadline <= 24 * 3_600_000) {
    return NextResponse.json(
      { error: 'Cannot leave within 24 hours of the deadline.' },
      { status: 403 }
    )
  }

  // ── Find student's pending hold ─────────────────────────────────────────────
  const participation = await prisma.inquiryParticipant.findUnique({
    where: {
      inquiry_id_student_id: { inquiry_id: params.id, student_id: user.id },
    },
    select: {
      id:               true,
      quantity:         true,
      committed_amount: true,
      status:           true,
    },
  })

  if (!participation || participation.status !== 'JOINED') {
    return NextResponse.json(
      { error: 'No active participation found for this inquiry.' },
      { status: 404 }
    )
  }

  const holdAmount = typeof participation.committed_amount === 'number'
    ? participation.committed_amount
    : (participation.committed_amount as unknown as { toNumber(): number }).toNumber()

  // ── Transaction: release hold + decrement participant count ──────────────────
  await prisma.$transaction(async (tx) => {
    // Release hold (mark REFUNDED — funds never left the wallet)
    await releaseHold(participation.id)

    // Decrement participant count, floor at 0
    const newCount = Math.max(0, inquiry.current_participants - participation.quantity)
    await tx.collectiveInquiry.update({
      where: { id: params.id },
      data:  { current_participants: newCount },
    })

    // Decrement student's joined_inquiries counter
    await tx.studentProfile.update({
      where: { id: user.id },
      data:  { joined_inquiries: { increment: -1 } },
    })
  })

  return NextResponse.json({
    success:        true,
    refundedAmount: holdAmount,
  })
}
