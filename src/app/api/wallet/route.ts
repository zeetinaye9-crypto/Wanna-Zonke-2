import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'
import { buildWalletSummary } from '@/lib/wallet'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Load the role-specific wallet balance and recent transactions
  const [dbUser, transactions] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        full_name: true,
        role: true,
        student_profile:   { select: { wallet_balance: true } },
        wholesaler_profile: { select: { wallet_balance: true } },
        investor_profile:  { select: { total_invested: true } },
      },
    }),
    prisma.transaction.findMany({
      where: { user_id: user.id },
      orderBy: { created_at: 'desc' },
      take: 5,
      select: {
        id: true,
        transaction_type: true,
        amount: true,
        fee: true,
        status: true,
        payment_method: true,
        reference_id: true,
        created_at: true,
        code_verified_at: true,
      },
    }),
  ])

  if (!dbUser) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  // Resolve balance from the correct profile
  const profile = dbUser as unknown as { student_profile?: { wallet_balance: number }; wholesaler_profile?: { wallet_balance: number } }
  const rawBalance =
    profile.student_profile?.wallet_balance ??
    profile.wholesaler_profile?.wallet_balance ??
    0

  const walletBalance = typeof rawBalance === 'number' ? rawBalance : (rawBalance as { toNumber(): number }).toNumber()

  // Build all-time transactions for summary stats (lightweight query)
  const allTx = await prisma.transaction.findMany({
    where: { user_id: user.id },
    select: { status: true, amount: true, transaction_type: true },
  })

  const summary = buildWalletSummary(walletBalance, allTx)

  return NextResponse.json({
    data: {
      summary,
      recent_transactions: transactions.map(tx => ({
        ...tx,
        amount: typeof tx.amount === 'number' ? tx.amount : (tx.amount as unknown as { toNumber(): number }).toNumber(),
        fee: typeof tx.fee === 'number' ? tx.fee : (tx.fee as unknown as { toNumber(): number }).toNumber(),
        created_at: tx.created_at.toISOString(),
        code_verified_at: tx.code_verified_at?.toISOString() ?? null,
      })),
    },
  })
}
