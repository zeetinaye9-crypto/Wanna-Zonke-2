import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const transaction = await prisma.transaction.findUnique({
    where: { id: params.id },
  })

  if (!transaction) {
    return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
  }

  // Ownership check — users can only see their own transactions
  if (transaction.user_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  return NextResponse.json({
    data: {
      ...transaction,
      amount: typeof transaction.amount === 'number'
        ? transaction.amount
        : (transaction.amount as unknown as { toNumber(): number }).toNumber(),
      fee: typeof transaction.fee === 'number'
        ? transaction.fee
        : (transaction.fee as unknown as { toNumber(): number }).toNumber(),
      // Mask forensic code for display — show only first 4 chars
      forensic_id_code_masked: transaction.forensic_id_code
        ? `${transaction.forensic_id_code.slice(0, 4)}-****-****`
        : null,
      created_at: transaction.created_at.toISOString(),
      code_verified_at: transaction.code_verified_at?.toISOString() ?? null,
    },
  })
}
