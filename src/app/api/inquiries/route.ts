import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'
import { DEFAULT_SETTINGS } from '@/lib/platform'
import crypto from 'crypto'

export const dynamic = 'force-dynamic'

// ── Invite code generator ─────────────────────────────────────────────────────
// Format: 8 uppercase alphanumeric chars — e.g. KRTNTX9K
// Matches /inquiries/invite/:code
const INVITE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generateInviteCode(): string {
  const bytes = crypto.randomBytes(8)
  return Array.from(bytes)
    .map(b => INVITE_CHARS[b % INVITE_CHARS.length])
    .join('')
}

// ── Deadline validation ───────────────────────────────────────────────────────
const MIN_HOURS = 48
const MAX_DAYS  = 30

function validateDeadline(deadline: string): { ok: boolean; error?: string; date?: Date } {
  const parsed = new Date(deadline)
  if (isNaN(parsed.getTime())) {
    return { ok: false, error: 'Invalid deadline date.' }
  }
  const now      = Date.now()
  const diffMs   = parsed.getTime() - now
  const diffHrs  = diffMs / 3_600_000
  const diffDays = diffMs / 86_400_000

  if (diffHrs < MIN_HOURS) {
    return { ok: false, error: `Deadline must be at least ${MIN_HOURS} hours from now.` }
  }
  if (diffDays > MAX_DAYS) {
    return { ok: false, error: `Deadline cannot exceed ${MAX_DAYS} days from now.` }
  }
  return { ok: true, date: parsed }
}

// ── Route handler ─────────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = request.nextUrl
  const status    = searchParams.get('status')     // 'open' | null
  const studentId = searchParams.get('studentId')  // filter by participant
  const type      = searchParams.get('type')       // 'COSMETICS' | 'GROOMING' | null

  const now = new Date()

  const inquiries = await prisma.collectiveInquiry.findMany({
    where: {
      ...(type ? { inquiry_type: type as 'COSMETICS' | 'GROOMING' } : {}),
      ...(status === 'open' ? { deadline: { gt: now }, status: 'OPEN' } : {}),
      ...(studentId ? {
        participants: { some: { student_id: studentId } },
      } : {}),
    },
    select: {
      id:                      true,
      title:                   true,
      inquiry_type:            true,
      product_service_details: true,
      threshold_participants:  true,
      current_participants:    true,
      deadline:                true,
      status:                  true,
      invite_link_code:        true,
      created_at:              true,
    },
    orderBy: { created_at: 'desc' },
    take: 50,
  })

  const data = inquiries.map(inq => {
    const details = inq.product_service_details as Record<string, unknown> | null
    return {
      id:               inq.id,
      title:            inq.title,
      type:             inq.inquiry_type,
      targetPrice:      typeof details?.target_price_usd   === 'number' ? details.target_price_usd   : null,
      quantity:         typeof details?.quantity_per_person === 'number' ? details.quantity_per_person : null,
      threshold:        inq.threshold_participants,
      participantsCount: inq.current_participants,
      deadline:         inq.deadline.toISOString(),
      status:           inq.status,
      created_at:       inq.created_at.toISOString(),
    }
  })

  return NextResponse.json({ data })
}

export async function POST(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Only students can create inquiries
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true },
  })
  if (dbUser?.role !== 'STUDENT') {
    return NextResponse.json({ error: 'Only students can create collective inquiries.' }, { status: 403 })
  }

  // ── Parse body ──────────────────────────────────────────────────────────────
  const body = await request.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })

  const {
    type,
    productName,
    description,
    quantity,
    targetPrice,
    deadline,
  } = body as {
    type?:        string
    productName?: string
    description?: string
    quantity?:    number
    targetPrice?: number
    deadline?:    string
  }

  // ── Validation ──────────────────────────────────────────────────────────────
  if (!type || !['COSMETICS', 'GROOMING'].includes(type)) {
    return NextResponse.json(
      { error: 'type must be COSMETICS or GROOMING.' },
      { status: 400 }
    )
  }

  if (!productName || productName.trim().length < 3) {
    return NextResponse.json(
      { error: 'productName must be at least 3 characters.' },
      { status: 400 }
    )
  }

  if (!description || description.trim().length < 10) {
    return NextResponse.json(
      { error: 'description must be at least 10 characters.' },
      { status: 400 }
    )
  }

  if (!quantity || quantity < 1 || !Number.isInteger(quantity)) {
    return NextResponse.json(
      { error: 'quantity must be a positive integer.' },
      { status: 400 }
    )
  }

  if (!targetPrice || targetPrice < 0.01) {
    return NextResponse.json(
      { error: 'targetPrice must be greater than $0.01.' },
      { status: 400 }
    )
  }

  if (!deadline) {
    return NextResponse.json({ error: 'deadline is required.' }, { status: 400 })
  }

  const deadlineResult = validateDeadline(deadline)
  if (!deadlineResult.ok) {
    return NextResponse.json({ error: deadlineResult.error }, { status: 400 })
  }

  // ── Platform threshold from env / DEFAULT_SETTINGS ──────────────────────────
  const threshold =
    type === 'COSMETICS'
      ? DEFAULT_SETTINGS.cosmeticsMinParticipants   // env: PLATFORM_COSMETICS_MIN_PARTICIPANTS, default 20
      : DEFAULT_SETTINGS.groomingMinParticipants    // env: PLATFORM_GROOMING_MIN_PARTICIPANTS,  default 5

  // ── Student profile check ───────────────────────────────────────────────────
  const student = await prisma.studentProfile.findUnique({ where: { id: user.id } })
  if (!student) {
    return NextResponse.json({ error: 'Student profile not found.' }, { status: 404 })
  }

  // ── Create inquiry ──────────────────────────────────────────────────────────
  // Retry once if invite code collides (astronomically unlikely with 8 chars from 32-char set)
  let inquiry
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      inquiry = await prisma.collectiveInquiry.create({
        data: {
          creator_id:            user.id,
          inquiry_type:          type as 'COSMETICS' | 'GROOMING',
          title:                 productName.trim(),
          description:           description.trim(),
          product_service_details: {
            product:              productName.trim(),
            quantity_per_person:  quantity,
            target_price_usd:     targetPrice,
            type:                 type.toLowerCase(),
          },
          threshold_participants: threshold,
          current_participants:  0,
          deadline:              deadlineResult.date!,
          invite_link_code:      generateInviteCode(),
          status:                'OPEN',
        },
      })
      break
    } catch (err: unknown) {
      const isUniqueViolation =
        typeof err === 'object' && err !== null &&
        'code' in err && (err as { code: string }).code === 'P2002'
      if (isUniqueViolation && attempt === 0) continue
      throw err
    }
  }

  if (!inquiry) {
    return NextResponse.json({ error: 'Failed to create inquiry.' }, { status: 500 })
  }

  // ── Build invite URL ────────────────────────────────────────────────────────
  const baseUrl = process.env.NEXTAUTH_URL ?? 'http://localhost:3000'
  const inviteUrl = `${baseUrl}/inquiries/invite/${inquiry.invite_link_code}`

  return NextResponse.json(
    {
      data: {
        id:               inquiry.id,
        title:            inquiry.title,
        type:             inquiry.inquiry_type,
        status:           inquiry.status,
        threshold:        inquiry.threshold_participants,
        current:          inquiry.current_participants,
        deadline:         inquiry.deadline.toISOString(),
        invite_code:      inquiry.invite_link_code,
        invite_url:       inviteUrl,
        created_at:       inquiry.created_at.toISOString(),
      },
    },
    { status: 201 }
  )
}
