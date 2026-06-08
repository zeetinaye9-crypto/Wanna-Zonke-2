import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { chargeHolds, releaseAllHolds } from '@/lib/holds'

export const dynamic = 'force-dynamic'

// ── Cron auth guard ───────────────────────────────────────────────────────────
// Set CRON_SECRET in env; call with Authorization: Bearer <secret>
function isCronAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return true // dev: allow unauthenticated
  const auth = request.headers.get('authorization') ?? ''
  return auth === `Bearer ${secret}`
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function toNumber(val: unknown): number {
  if (typeof val === 'number') return val
  if (val && typeof (val as { toNumber(): number }).toNumber === 'function') {
    return (val as { toNumber(): number }).toNumber()
  }
  return 0
}

async function createParticipantNotifications(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  inquiryId: string,
  title: string,
  message: (_holdAmount: number) => string,
) {
  const participants = await tx.inquiryParticipant.findMany({
    where:  { inquiry_id: inquiryId, status: { in: ['JOINED', 'CHARGED'] } },
    select: { student_id: true, committed_amount: true },
  })

  await tx.notification.createMany({
    data: participants.map(p => ({
      user_id:    p.student_id,
      type:       'INQUIRY_UPDATE' as const,
      title,
      message:    message(toNumber(p.committed_amount)),
      read:       false,
      action_url: `/inquiries/${inquiryId}`,
    })),
    skipDuplicates: true,
  })

  return participants.length
}

// ── Route handler ─────────────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date()

  // Fetch all overdue OPEN inquiries
  const expired = await prisma.collectiveInquiry.findMany({
    where: { deadline: { lt: now }, status: 'OPEN' },
    select: {
      id:                     true,
      title:                  true,
      creator_id:             true,
      current_participants:   true,
      threshold_participants: true,
      product_service_details: true,
    },
  })

  let funded = 0, partial = 0, failed = 0

  for (const inquiry of expired) {
    const { id, title, creator_id, current_participants, threshold_participants } = inquiry

    // ── Case A: fully funded ────────────────────────────────────────────────────
    if (current_participants >= threshold_participants) {
      await chargeHolds(id)  // sets status=FULFILLED, charges wallets

      await prisma.$transaction(async (tx) => {
        await createParticipantNotifications(
          tx, id,
          `${title} — funded! 🎉`,
          (amt) => `Great news! "${title}" reached its goal. Your wallet was charged $${amt.toFixed(2)}.`,
        )
      })
      funded++

    // ── Case B: partially met ───────────────────────────────────────────────────
    } else if (current_participants > 0) {
      const discountPct = Math.floor((current_participants / threshold_participants) * 100)
      const partialDeadline = new Date(now.getTime() + 48 * 3_600_000)

      await prisma.$transaction(async (tx) => {
        await tx.collectiveInquiry.update({
          where: { id },
          data:  { status: 'PARTIALLY_MET', partial_deadline: partialDeadline },
        })

        const participants = await tx.inquiryParticipant.findMany({
          where:  { inquiry_id: id, status: 'JOINED' },
          select: { student_id: true, committed_amount: true },
        })

        await tx.notification.createMany({
          data: participants.map(p => {
            const original   = toNumber(p.committed_amount)
            const discounted = parseFloat((original * discountPct / 100).toFixed(2))
            return {
              user_id:    p.student_id,
              type:       'INQUIRY_UPDATE' as const,
              title:      `${title} — partial option available`,
              message:    `"${title}" didn't reach its full threshold. You can proceed at ` +
                          `${discountPct}% of the price ($${discounted.toFixed(2)}) ` +
                          `or receive a full refund. Decide within 48 hours.`,
              read:       false,
              action_url: `/inquiries/${id}`,
            }
          }),
          skipDuplicates: true,
        })
      })
      partial++

    // ── Case C: no participants ─────────────────────────────────────────────────
    } else {
      await releaseAllHolds(id)

      await prisma.$transaction(async (tx) => {
        await tx.collectiveInquiry.update({
          where: { id },
          data:  { status: 'FAILED' },
        })

        await tx.notification.create({
          data: {
            user_id:    creator_id,
            type:       'INQUIRY_UPDATE',
            title:      `${title} — expired`,
            message:    `Your inquiry "${title}" expired with no participants. ` +
                        `Consider creating a new one with a longer deadline.`,
            read:       false,
            action_url: '/inquiries',
          },
        })
      })
      failed++
    }
  }

  return NextResponse.json({
    resolved: expired.length,
    funded,
    partial,
    failed,
  })
}
