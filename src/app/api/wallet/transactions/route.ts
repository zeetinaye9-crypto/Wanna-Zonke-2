import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'
import { TX_PAGE_SIZE, TX_FILTER_TABS } from '@/lib/wallet'
import type { TxFilterKey } from '@/lib/wallet'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = request.nextUrl
  const page   = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const filter = (searchParams.get('filter') ?? 'ALL') as TxFilterKey

  // Resolve which transaction types to include for the filter
  const filterTab = TX_FILTER_TABS.find(t => t.key === filter)
  const types = filterTab?.types ? [...filterTab.types] as string[] : null

  const where = {
    user_id: user.id,
    ...(types ? { transaction_type: { in: types } } : {}),
  }

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { created_at: 'desc' },
      skip: (page - 1) * TX_PAGE_SIZE,
      take: TX_PAGE_SIZE,
      select: {
        id: true,
        transaction_type: true,
        amount: true,
        fee: true,
        status: true,
        payment_method: true,
        reference_id: true,
        metadata: true,
        created_at: true,
        code_verified_at: true,
      },
    }),
    prisma.transaction.count({ where }),
  ])

  const totalPages = Math.ceil(total / TX_PAGE_SIZE)

  return NextResponse.json({
    data: {
      transactions: transactions.map(tx => ({
        ...tx,
        amount: typeof tx.amount === 'number' ? tx.amount : (tx.amount as unknown as { toNumber(): number }).toNumber(),
        fee: typeof tx.fee === 'number' ? tx.fee : (tx.fee as unknown as { toNumber(): number }).toNumber(),
        created_at: tx.created_at.toISOString(),
        code_verified_at: tx.code_verified_at?.toISOString() ?? null,
      })),
      pagination: {
        page,
        total,
        total_pages: totalPages,
        per_page: TX_PAGE_SIZE,
        has_next: page < totalPages,
        has_prev: page > 1,
      },
    },
  })
}
