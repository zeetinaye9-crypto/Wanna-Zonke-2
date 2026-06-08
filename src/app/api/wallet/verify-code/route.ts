import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'
import { verifyForensicCode, isCodeExpired, getPaymentTier } from '@/lib/forensic'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })

  const { transaction_id, code, pin } = body as {
    transaction_id?: string
    code?: string
    pin?: string
  }

  if (!transaction_id || !code) {
    return NextResponse.json({ error: 'transaction_id and code are required.' }, { status: 400 })
  }

  // ── Load transaction ──────────────────────────────────────────────────────
  const tx = await prisma.transaction.findUnique({ where: { id: transaction_id } })

  if (!tx) return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 })
  if (tx.user_id !== user.id) return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  if (tx.status !== 'PENDING') {
    return NextResponse.json({ error: 'This transaction has already been processed.' }, { status: 409 })
  }

  // ── Expiry check ──────────────────────────────────────────────────────────
  if (isCodeExpired(tx.created_at)) {
    return NextResponse.json(
      { error: 'Verification code has expired. Please generate a new one.' },
      { status: 410 }
    )
  }

  // ── Code validation ───────────────────────────────────────────────────────
  const isValid = await verifyForensicCode(code, tx.forensic_id_code)
  if (!isValid) {
    return NextResponse.json({ error: 'Incorrect verification code. Please check your SMS or Verification Center.' }, { status: 422 })
  }

  // ── Tier 3 PIN check ──────────────────────────────────────────────────────
  const amount = typeof tx.amount === 'number' ? tx.amount : (tx.amount as unknown as { toNumber(): number }).toNumber()
  const tier   = getPaymentTier(amount)

  if (tier === 3) {
    if (!pin || pin.length < 4) {
      return NextResponse.json({ error: 'PIN is required for transactions over $200.' }, { status: 422 })
    }
    // In production: verify PIN hash stored on user profile.
    // For MVP: accept any 4–6 digit PIN (PIN setup comes in a later session).
    if (!/^\d{4,6}$/.test(pin)) {
      return NextResponse.json({ error: 'PIN must be 4–6 digits.' }, { status: 422 })
    }
  }

  // ── Process transaction ───────────────────────────────────────────────────
  const now = new Date()

  await prisma.$transaction(async (tx_prisma) => {
    // 1. Mark transaction as COMPLETED
    await tx_prisma.transaction.update({
      where: { id: transaction_id },
      data: {
        status:           'COMPLETED',
        code_verified_at: now,
      },
    })

    // 2. Update wallet balance (deposits add, payments subtract)
    const isCredit = ['DEPOSIT', 'REFUND'].includes(tx.transaction_type)
    const delta    = isCredit ? amount : -amount

    if (tx.transaction_type !== 'INVESTMENT') {
      // For investments, funds go to escrow — balance handled separately
      await tx_prisma.studentProfile.updateMany({
        where: { id: user.id },
        data: {
          wallet_balance: { increment: delta },
        },
      })
    }

    // 3. Mark the matching CODE_GENERATED notification as read
    // Find by matching the transaction_id in metadata or by title match
    const codeNotifications = await tx_prisma.notification.findMany({
      where: {
        user_id: user.id,
        type:    'CODE_GENERATED',
        read:    false,
      },
      orderBy: { created_at: 'desc' },
      take: 10,
    })

    // Mark the most recent unread code notification as read
    if (codeNotifications.length > 0) {
      await tx_prisma.notification.update({
        where: { id: codeNotifications[0].id },
        data:  { read: true },
      })
    }

    // 4. Create a PAYMENT_RECEIVED / DEPOSIT notification
    await tx_prisma.notification.create({
      data: {
        user_id:    user.id,
        type:       isCredit ? 'PAYMENT_RECEIVED' : 'PAYMENT_RECEIVED',
        title:      isCredit ? 'Funds received' : 'Payment confirmed',
        message:    isCredit
          ? `$${amount.toFixed(2)} has been added to your Shereni Wallet.`
          : `$${amount.toFixed(2)} payment confirmed and processed.`,
        read:       false,
        action_url: '/dashboard/student/wallet',
      },
    })
  })

  return NextResponse.json({
    data: {
      message:          'Payment verified and processed successfully.',
      transaction_id,
      amount_processed: amount,
      tier,
      verified_at:      now.toISOString(),
    },
  })
}
