/**
 * lib/holds.ts — Pre-authorisation hold management
 *
 * The schema has no separate Hold model. Holds are represented by
 * InquiryParticipant rows where:
 *   status = JOINED  → hold PENDING  (funds earmarked, not yet moved)
 *   status = REFUNDED→ hold RELEASED (inquiry failed or student left)
 *   status = CHARGED → hold CHARGED  (threshold met, funds transferred)
 *
 * wallet_balance is Decimal USD — all arithmetic uses JavaScript numbers
 * converted via .toNumber() / parseFloat().
 */

import prisma from '@/lib/prisma'

// ── Types (mirroring the schema's InquiryParticipant fields we care about) ────

export interface HoldRecord {
  id:               string
  student_id:       string
  inquiry_id:       string
  committed_amount: number   // USD, e.g. 18.00
  status:           'JOINED' | 'LOCKED' | 'CHARGED' | 'REFUNDED' | 'LEFT'
  joined_at:        Date
}

// ── createHold ────────────────────────────────────────────────────────────────
/**
 * Creates a JOINED InquiryParticipant row (the "pending hold").
 * Does NOT deduct from wallet — funds are earmarked only.
 */
export async function createHold(
  studentId:  string,
  inquiryId:  string,
  amount:     number,  // USD
  quantity:   number,
): Promise<HoldRecord> {
  const row = await prisma.inquiryParticipant.create({
    data: {
      student_id:       studentId,
      inquiry_id:       inquiryId,
      quantity,
      committed_amount: amount,
      status:           'JOINED',
    },
  })

  return {
    id:               row.id,
    student_id:       row.student_id,
    inquiry_id:       row.inquiry_id,
    committed_amount: typeof row.committed_amount === 'number'
      ? row.committed_amount
      : (row.committed_amount as unknown as { toNumber(): number }).toNumber(),
    status:           row.status as HoldRecord['status'],
    joined_at:        row.joined_at,
  }
}

// ── releaseHold ───────────────────────────────────────────────────────────────
/**
 * Releases a single hold by marking the participant row as REFUNDED.
 * No wallet adjustment — the funds never left the student's wallet.
 */
export async function releaseHold(holdId: string): Promise<void> {
  await prisma.inquiryParticipant.update({
    where: { id: holdId },
    data:  { status: 'REFUNDED' },
  })
}

// ── releaseAllHolds ───────────────────────────────────────────────────────────
/**
 * Batch-releases all PENDING (JOINED) holds for a given inquiry.
 * Called when an inquiry fails to meet its threshold by the deadline.
 */
export async function releaseAllHolds(inquiryId: string): Promise<{ count: number }> {
  const result = await prisma.inquiryParticipant.updateMany({
    where: { inquiry_id: inquiryId, status: 'JOINED' },
    data:  { status: 'REFUNDED' },
  })
  return { count: result.count }
}

// ── chargeHolds ───────────────────────────────────────────────────────────────
/**
 * Called by an external trigger (cron / Paynow webhook) once the inquiry
 * threshold is confirmed met and a wholesaler/provider has been assigned.
 *
 * For each JOINED participant:
 *   1. Deduct committed_amount from student wallet
 *   2. Mark participant as CHARGED, set charged_amount
 *
 * After all participants are charged:
 *   3. Add total collected to the inquiry creator's wallet
 *   4. Set inquiry status = 'FULFILLED'
 *
 * All runs inside a single Prisma transaction for atomicity.
 */
export async function chargeHolds(inquiryId: string): Promise<{ chargedCount: number; totalCollected: number }> {
  const participants = await prisma.inquiryParticipant.findMany({
    where:   { inquiry_id: inquiryId, status: 'JOINED' },
    include: { student: { select: { id: true, wallet_balance: true } } },
  })

  if (participants.length === 0) {
    return { chargedCount: 0, totalCollected: 0 }
  }

  // Fetch inquiry creator
  const inquiry = await prisma.collectiveInquiry.findUnique({
    where:  { id: inquiryId },
    select: { creator_id: true },
  })
  if (!inquiry) throw new Error(`Inquiry ${inquiryId} not found`)

  let totalCollected = 0

  await prisma.$transaction(async (tx) => {
    for (const p of participants) {
      const amount = typeof p.committed_amount === 'number'
        ? p.committed_amount
        : (p.committed_amount as unknown as { toNumber(): number }).toNumber()

      // Deduct from student wallet
      await tx.studentProfile.update({
        where: { id: p.student_id },
        data:  { wallet_balance: { increment: -amount } },
      })

      // Mark as charged
      await tx.inquiryParticipant.update({
        where: { id: p.id },
        data:  { status: 'CHARGED', charged_amount: amount },
      })

      totalCollected += amount
    }

    // Credit the creator's wallet
    await tx.studentProfile.update({
      where: { id: inquiry.creator_id },
      data:  { wallet_balance: { increment: totalCollected } },
    })

    // Mark inquiry fulfilled
    await tx.collectiveInquiry.update({
      where: { id: inquiryId },
      data:  { status: 'FULFILLED' },
    })
  })

  return { chargedCount: participants.length, totalCollected }
}

// ── getStudentHoldsTotal ──────────────────────────────────────────────────────
/**
 * Returns the total USD amount currently held (JOINED status) across all
 * inquiries for a given student. Used for effective balance checks:
 *   effectiveBalance = wallet_balance - getStudentHoldsTotal(studentId)
 */
export async function getStudentHoldsTotal(studentId: string): Promise<number> {
  const rows = await prisma.inquiryParticipant.findMany({
    where:  { student_id: studentId, status: 'JOINED' },
    select: { committed_amount: true },
  })

  return rows.reduce((sum, r) => {
    const amt = typeof r.committed_amount === 'number'
      ? r.committed_amount
      : (r.committed_amount as unknown as { toNumber(): number }).toNumber()
    return sum + amt
  }, 0)
}
