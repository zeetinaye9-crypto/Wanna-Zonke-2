import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'
import { getStudentHoldsTotal } from '@/lib/holds'

export const dynamic = 'force-dynamic'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Must be a student
  const dbUser = await prisma.user.findUnique({
    where:  { id: user.id },
    select: { role: true },
  })
  if (dbUser?.role !== 'STUDENT') {
    return NextResponse.json({ error: 'Only students can join inquiries.' }, { status: 403 })
  }

  // ── Parse body ──────────────────────────────────────────────────────────────
  const body = await request.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })

  const { quantity } = body as { quantity?: unknown }

  if (
    quantity === undefined ||
    typeof quantity !== 'number' ||
    !Number.isInteger(quantity) ||
    quantity < 1
  ) {
    return NextResponse.json(
      { error: 'quantity must be a positive integer.' },
      { status: 400 }
    )
  }

  // ── Load inquiry ────────────────────────────────────────────────────────────
  const inquiry = await prisma.collectiveInquiry.findUnique({
    where:  { id: params.id },
    select: {
      id:                      true,
      status:                  true,
      deadline:                true,
      current_participants:    true,
      threshold_participants:  true,
      product_service_details: true,
    },
  })

  if (!inquiry) {
    return NextResponse.json({ error: 'Inquiry not found.' }, { status: 404 })
  }

  // ── Status checks ────────────────────────────────────────────────────────────
  if (new Date() > inquiry.deadline) {
    return NextResponse.json(
      { error: 'This inquiry has expired. The deadline has passed.' },
      { status: 409 }
    )
  }

  if (inquiry.status !== 'OPEN') {
    return NextResponse.json(
      { error: `This inquiry is no longer accepting participants (status: ${inquiry.status}).` },
      { status: 409 }
    )
  }

  // ── Check duplicate join ─────────────────────────────────────────────────────
  const existing = await prisma.inquiryParticipant.findUnique({
    where: { inquiry_id_student_id: { inquiry_id: params.id, student_id: user.id } },
  })
  if (existing) {
    return NextResponse.json(
      { error: 'You have already joined this inquiry.' },
      { status: 409 }
    )
  }

  // ── Extract target price from JSON metadata ──────────────────────────────────
  const details    = inquiry.product_service_details as Record<string, unknown> | null
  const targetPrice = typeof details?.target_price_usd === 'number'
    ? details.target_price_usd
    : null

  if (targetPrice === null) {
    return NextResponse.json(
      { error: 'Inquiry is missing pricing information. Contact the creator.' },
      { status: 400 }
    )
  }

  const holdAmount = quantity * targetPrice  // USD

  // ── Balance check (wallet minus existing holds) ───────────────────────────────
  const [student, existingHoldsTotal] = await Promise.all([
    prisma.studentProfile.findUnique({
      where:  { id: user.id },
      select: { wallet_balance: true },
    }),
    getStudentHoldsTotal(user.id),
  ])

  if (!student) {
    return NextResponse.json({ error: 'Student profile not found.' }, { status: 404 })
  }

  const walletBalance = typeof student.wallet_balance === 'number'
    ? student.wallet_balance
    : (student.wallet_balance as unknown as { toNumber(): number }).toNumber()

  const availableBalance = walletBalance - existingHoldsTotal

  if (availableBalance < holdAmount) {
    return NextResponse.json(
      {
        error: 'Insufficient funds.',
        detail: `This commitment requires $${holdAmount.toFixed(2)}. ` +
                `Your available balance is $${availableBalance.toFixed(2)} ` +
                `($${walletBalance.toFixed(2)} wallet − $${existingHoldsTotal.toFixed(2)} held).`,
        required:  holdAmount,
        available: availableBalance,
      },
      { status: 402 }
    )
  }

  // ── Create hold + increment participant count (atomic) ──────────────────────
  const { hold, newParticipantCount } = await prisma.$transaction(async (tx) => {
    const created = await tx.inquiryParticipant.create({
      data: {
        student_id:       user.id,
        inquiry_id:       params.id,
        quantity,
        committed_amount: holdAmount,
        status:           'JOINED',
      },
    })

    const updated = await tx.collectiveInquiry.update({
      where: { id: params.id },
      data:  { current_participants: { increment: quantity } },
      select: { current_participants: true },
    })

    await tx.studentProfile.update({
      where: { id: user.id },
      data:  { joined_inquiries: { increment: 1 } },
    })

    return {
      hold:                 created,
      newParticipantCount:  updated.current_participants,
    }
  })

  return NextResponse.json(
    {
      success:            true,
      holdId:             hold.id,
      holdAmount,
      newParticipantCount,
      thresholdMet:       newParticipantCount >= inquiry.threshold_participants,
    },
    { status: 200 }
  )
}
