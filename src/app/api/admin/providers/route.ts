import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 20

export async function GET(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true } })
  if (dbUser?.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const sp       = request.nextUrl.searchParams
  const tab      = sp.get('status')   ?? 'PENDING'  // PENDING | TESTING | VERIFIED | REJECTED
  const search   = sp.get('search')?.trim() ?? ''
  const category = sp.get('category') ?? ''
  const page     = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit    = Math.min(PAGE_SIZE, parseInt(sp.get('limit') ?? String(PAGE_SIZE)))

  // Map spec tab → actual schema filter
  type TestingStatusValue = 'IN_TESTING' | 'VERIFIED' | 'FAILED'
  const statusMap: Record<string, TestingStatusValue> = {
    PENDING:  'IN_TESTING',
    TESTING:  'IN_TESTING',
    VERIFIED: 'VERIFIED',
    REJECTED: 'FAILED',
  }
  const testingStatus = statusMap[tab] ?? 'IN_TESTING'

  // For PENDING/TESTING tabs, we disambiguate by presence of a test_assignment
  const hasAssignment = tab === 'TESTING' ? true : tab === 'PENDING' ? false : undefined

  const nameFilter = search
    ? { user: { full_name: { contains: search, mode: 'insensitive' as const } } }
    : {}

  const categoryFilter = category
    ? { service_categories: { has: category } }
    : {}

  // Build the where clause
  const where = {
    testing_status: testingStatus,
    ...nameFilter,
    ...categoryFilter,
    ...(hasAssignment === true  ? { test_assignment: { isNot: null } } : {}),
    ...(hasAssignment === false ? { test_assignment: null } : {}),
  }

  const [providers, total] = await Promise.all([
    prisma.providerProfile.findMany({
      where,
      include: {
        user:            { select: { id: true, full_name: true, email: true, created_at: true } },
        test_assignment: { select: { id: true, deadline: true, status: true } },
      },
      orderBy: { user: { created_at: 'desc' } },
      skip:  (page - 1) * limit,
      take:  limit,
    }),
    prisma.providerProfile.count({ where }),
  ])

  // Get counts per tab for badge display
  const [pendingCount, testingCount, verifiedCount, rejectedCount] = await Promise.all([
    prisma.providerProfile.count({ where: { testing_status: 'IN_TESTING', test_assignment: null } }),
    prisma.providerProfile.count({ where: { testing_status: 'IN_TESTING', test_assignment: { isNot: null } } }),
    prisma.providerProfile.count({ where: { testing_status: 'VERIFIED' } }),
    prisma.providerProfile.count({ where: { testing_status: 'FAILED'   } }),
  ])

  const shaped = (providers as unknown as Array<{
    id: string
    service_categories: string[]
    testing_status: string
    registration_fee_paid: boolean
    availability_calendar: Record<string, unknown>
    user: { id: string; full_name: string; email: string; created_at: Date }
    test_assignment: { id: string; deadline: Date; status: string } | null
  }>).map(p => {
    const appMeta = p.availability_calendar?.application as Record<string, unknown> | undefined
    return {
      id:               p.id,
      name:             p.user.full_name,
      email:            p.user.email,
      serviceCategory:  p.service_categories[0] ?? 'Other',
      experienceDetails: typeof appMeta?.experience_details === 'string'
        ? appMeta.experience_details
        : '',
      createdAt:        p.user.created_at.toISOString(),
      testAssignment:   p.test_assignment
        ? {
            id:       p.test_assignment.id,
            deadline: p.test_assignment.deadline.toISOString(),
            status:   p.test_assignment.status,
          }
        : null,
    }
  })

  return NextResponse.json({
    providers:   shaped,
    total,
    page,
    totalPages:  Math.ceil(total / limit),
    counts: {
      PENDING:  pendingCount,
      TESTING:  testingCount,
      VERIFIED: verifiedCount,
      REJECTED: rejectedCount,
    },
  })
}
