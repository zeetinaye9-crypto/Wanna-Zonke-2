import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true } })
  if (dbUser?.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })

  const { providerId, testClientIds, testingDeadline } = body as {
    providerId?:     string
    testClientIds?:  unknown
    testingDeadline?: string
  }

  if (!providerId) return NextResponse.json({ error: 'providerId is required.' }, { status: 400 })

  if (!Array.isArray(testClientIds)) {
    return NextResponse.json({ error: 'testClientIds must be an array.' }, { status: 400 })
  }

  // Dedupe
  const uniqueIds: string[] = Array.from(
    new Set(testClientIds.filter((id): id is string => typeof id === 'string'))
  )

  if (uniqueIds.length !== 5) {
    return NextResponse.json(
      { error: `Exactly 5 unique test clients required. Got ${uniqueIds.length}.` },
      { status: 400 }
    )
  }

  // Validate all client IDs exist and are students
  const clients = await prisma.user.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, role: true },
  })

  if (clients.length !== 5) {
    const found = new Set(clients.map(c => c.id))
    const missing = uniqueIds.filter(id => !found.has(id))
    return NextResponse.json(
      { error: `User(s) not found: ${missing.join(', ')}` },
      { status: 404 }
    )
  }

  const nonStudents = clients.filter(c => c.role !== 'STUDENT')
  if (nonStudents.length > 0) {
    return NextResponse.json(
      { error: `All test clients must be students. Non-student IDs: ${nonStudents.map(c => c.id).join(', ')}` },
      { status: 400 }
    )
  }

  // Validate provider application
  type ProviderWithAssignment = {
    id: string
    testing_status: string
    test_assignment: { id: string } | null
  }
  const provider = await prisma.providerProfile.findUnique({
    where:  { id: providerId },
    select: { id: true, testing_status: true, test_assignment: { select: { id: true } } },
  }) as ProviderWithAssignment | null

  if (!provider) return NextResponse.json({ error: 'Provider profile not found.' }, { status: 404 })

  if (provider.testing_status !== 'IN_TESTING') {
    return NextResponse.json(
      { error: `Provider is not in PENDING state (current: ${provider.testing_status}).` },
      { status: 409 }
    )
  }

  const existing = await prisma.providerTestAssignment.findUnique({ where: { provider_id: providerId } })
  if (existing) {
    return NextResponse.json({ error: 'A test assignment already exists for this provider.' }, { status: 409 })
  }

  // Set deadline
  const deadline = testingDeadline
    ? new Date(testingDeadline)
    : new Date(Date.now() + 7 * 86_400_000)

  if (isNaN(deadline.getTime())) {
    return NextResponse.json({ error: 'Invalid testingDeadline.' }, { status: 400 })
  }

  // Transaction
  const assignment = await prisma.$transaction(async (tx) => {
    const created = await tx.providerTestAssignment.create({
      data: {
        provider_id:     providerId,
        test_client_ids: uniqueIds,
        status:          'PENDING',
        deadline,
      },
    })

    await tx.notification.create({
      data: {
        user_id:    providerId,
        type:       'SYSTEM',
        title:      'Test clients assigned',
        message:    `${uniqueIds.length} test clients have been assigned to evaluate your services. Deadline: ${deadline.toLocaleDateString('en-GB')}.`,
        read:       false,
        action_url: '/dashboard/provider',
      },
    })

    return created
  })

  return NextResponse.json(
    {
      success:         true,
      testId:          assignment.id,
      assignedClients: uniqueIds,
      deadline:        deadline.toISOString(),
    },
    { status: 201 }
  )
}
