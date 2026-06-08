import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

function toNumber(val: unknown): number {
  if (typeof val === 'number') return val
  if (val && typeof (val as { toNumber(): number }).toNumber === 'function') {
    return (val as { toNumber(): number }).toNumber()
  }
  return 0
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const { choice } = (body ?? {}) as { choice?: string }

  if (choice !== 'PROCEED' && choice !== 'REFUND') {
    return NextResponse.json(
      { error: 'choice must be "PROCEED" or "REFUND".' },
      { status: 400 }
    )
  }

  // ── Load inquiry ─────────────────────────────────────────────────────────────
  const inquiry = await prisma.collectiveInquiry.findUnique({
    where:  { id: params.id },
    select: {
      id:                     true,
      title:                  true,
      status:                 true,
      creator_id:             true,
      current_participants:   true,
      threshold_participants: true,
      partial_deadline:       true,
      product_service_details: true,
    },
  })

  if (!inquiry) return NextResponse.json({ error: 'Inquiry not found.' }, { status: 404 })

  if (inquiry.status !== 'PARTIALLY_MET') {
    return NextResponse.json(
      { error: 'This inquiry is not in a partial state.' },
      { status: 409 }
    )
  }

  if (!inquiry.partial_deadline || inquiry.partial_deadline < new Date()) {
    return NextResponse.json(
      { error: 'The partial decision window has expired.' },
      { status: 409 }
    )
  }

  // ── Load participant ─────────────────────────────────────────────────────────
  const participant = await prisma.inquiryParticipant.findUnique({
    where: {
      inquiry_id_student_id: { inquiry_id: params.id, student_id: user.id },
    },
    select: {
      id:               true,
      quantity:         true,
      committed_amount: true,
      status:           true,
      partial_choice:   true,
    },
  })

  if (!participant || participant.status !== 'JOINED') {
    return NextResponse.json(
      { error: 'No active participation found for this inquiry.' },
      { status: 404 }
    )
  }

  if (participant.partial_choice !== null) {
    return NextResponse.json(
      { error: `You have already chosen to ${participant.partial_choice.toLowerCase()} this inquiry.` },
      { status: 409 }
    )
  }

  // ── Calculate discounted amount ──────────────────────────────────────────────
  const original     = toNumber(participant.committed_amount)
  const discountPct  = Math.floor((inquiry.current_participants / inquiry.threshold_participants) * 100)
  const discounted   = parseFloat((original * discountPct / 100).toFixed(2))

  // ── Execute choice ───────────────────────────────────────────────────────────
  await prisma.$transaction(async (tx) => {
    if (choice === 'PROCEED') {
      // Deduct discounted amount from student wallet
      await tx.studentProfile.update({
        where: { id: user.id },
        data:  { wallet_balance: { increment: -discounted } },
      })

      // Credit creator wallet
      await tx.studentProfile.update({
        where: { id: inquiry.creator_id },
        data:  { wallet_balance: { increment: discounted } },
      })

      // Update participant
      await tx.inquiryParticipant.update({
        where: { id: participant.id },
        data: {
          status:         'CHARGED',
          charged_amount: discounted,
          partial_choice: 'PROCEED',
        },
      })

      // Notify student
      await tx.notification.create({
        data: {
          user_id:    user.id,
          type:       'INQUIRY_UPDATE',
          title:      `${inquiry.title} — proceeding at discount`,
          message:    `You chose to proceed with "${inquiry.title}" at ${discountPct}% of the price. ` +
                      `$${discounted.toFixed(2)} has been charged from your wallet.`,
          read:       false,
          action_url: `/inquiries/${params.id}`,
        },
      })
    } else {
      // REFUND — mark as refunded, no wallet change (hold never left wallet)
      await tx.inquiryParticipant.update({
        where: { id: participant.id },
        data:  { status: 'REFUNDED', partial_choice: 'REFUND' },
      })

      // Notify student
      await tx.notification.create({
        data: {
          user_id:    user.id,
          type:       'INQUIRY_UPDATE',
          title:      `${inquiry.title} — hold released`,
          message:    `Your hold of $${original.toFixed(2)} for "${inquiry.title}" has been released.`,
          read:       false,
          action_url: `/inquiries/${params.id}`,
        },
      })
    }
  })

  return NextResponse.json({
    success: true,
    action:  choice,
    amount:  choice === 'PROCEED' ? discounted : original,
  })
}
