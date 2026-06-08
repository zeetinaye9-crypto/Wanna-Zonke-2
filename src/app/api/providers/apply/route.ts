import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// ── Fee config ────────────────────────────────────────────────────────────────
// PLATFORM_PROVIDER_REGISTRATION_FEE is stored and compared in USD (Decimal).
// The spec mentions cents conversion but the schema uses Decimal USD throughout.
function getRegistrationFeeUsd(): number {
  const raw = parseInt(process.env.PLATFORM_PROVIDER_REGISTRATION_FEE ?? '10', 10)
  return isNaN(raw) || raw < 1 ? 10 : raw
}

export async function POST(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // ── Parse + validate body ───────────────────────────────────────────────────
  const body = await request.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })

  const { serviceCategory, experienceDetails, documentationUploads } = body as {
    serviceCategory?:      string
    experienceDetails?:    string
    documentationUploads?: unknown
  }

  if (!serviceCategory || serviceCategory.trim().length === 0) {
    return NextResponse.json({ error: 'serviceCategory is required.' }, { status: 400 })
  }

  if (!experienceDetails || experienceDetails.trim().length < 10) {
    return NextResponse.json(
      { error: 'experienceDetails must be at least 10 characters.' },
      { status: 400 }
    )
  }

  const docUrls: string[] = Array.isArray(documentationUploads)
    ? documentationUploads.filter((u): u is string => typeof u === 'string')
    : []

  // ── Load user + check role ──────────────────────────────────────────────────
  const dbUser = await prisma.user.findUnique({
    where:  { id: user.id },
    select: { role: true },
  })

  if (!dbUser) return NextResponse.json({ error: 'User not found.' }, { status: 404 })

  // Block if already a provider or admin
  if (dbUser.role === 'PROVIDER' || dbUser.role === 'ADMIN') {
    return NextResponse.json(
      { error: 'Your account is already registered as a provider.' },
      { status: 409 }
    )
  }

  // ── Check for existing pending/approved application ─────────────────────────
  // In the actual schema ProviderProfile IS the application.
  // IN_TESTING = PENDING, VERIFIED = APPROVED.
  const existingProfile = await prisma.providerProfile.findUnique({
    where:  { id: user.id },
    select: { testing_status: true },
  })

  if (existingProfile) {
    const status = existingProfile.testing_status
    if (status === 'IN_TESTING') {
      return NextResponse.json(
        { error: 'You already have a pending application under review.' },
        { status: 409 }
      )
    }
    if (status === 'VERIFIED') {
      return NextResponse.json(
        { error: 'Your provider application has already been approved.' },
        { status: 409 }
      )
    }
    // FAILED → allow re-application (fall through)
  }

  // ── Fee + balance check ─────────────────────────────────────────────────────
  const feeUsd = getRegistrationFeeUsd()

  const studentProfile = await prisma.studentProfile.findUnique({
    where:  { id: user.id },
    select: { wallet_balance: true },
  })

  // Non-student roles may not have a student profile — treat balance as 0
  const walletBalance = studentProfile
    ? typeof studentProfile.wallet_balance === 'number'
      ? studentProfile.wallet_balance
      : (studentProfile.wallet_balance as unknown as { toNumber(): number }).toNumber()
    : 0

  if (walletBalance < feeUsd) {
    return NextResponse.json(
      {
        error:     'Insufficient wallet balance.',
        required:  feeUsd,
        available: walletBalance,
        detail:    `Registration fee is $${feeUsd.toFixed(2)}. Your balance is $${walletBalance.toFixed(2)}.`,
      },
      { status: 402 }
    )
  }

  // ── Database transaction ────────────────────────────────────────────────────
  const result = await prisma.$transaction(async (tx) => {
    // 1. Deduct fee from student wallet
    if (studentProfile) {
      await tx.studentProfile.update({
        where: { id: user.id },
        data:  { wallet_balance: { increment: -feeUsd } },
      })
    }

    // 2. Record the fee transaction
    await tx.transaction.create({
      data: {
        user_id:          user.id,
        transaction_type: 'SERVICE_PAYMENT',
        amount:           feeUsd,
        fee:              0,
        status:           'COMPLETED',
        forensic_id_code: `PROV-FEE-${Date.now()}`,
        payment_method:   'WALLET',
        reference_id:     `provider-reg-${user.id.slice(0, 8)}`,
        metadata: {
          type:       'provider_registration_fee',
          fee_usd:    feeUsd,
          refundable: true,
          refund_pct: 75,
        },
      },
    })

    // 3. Create (or update) ProviderProfile as the application record.
    //    Store application metadata in availability_calendar under "application" key
    //    until a dedicated ProviderApplication migration is run.
    const applicationMeta = {
      service_category:   serviceCategory.trim(),
      experience_details: experienceDetails.trim(),
      documentation_urls: docUrls,
      applied_at:         new Date().toISOString(),
      fee_paid_usd:       feeUsd,
    }

    let profile
    if (existingProfile) {
      // Re-application after FAILED status
      profile = await tx.providerProfile.update({
        where: { id: user.id },
        data: {
          testing_status:        'IN_TESTING',
          registration_fee_paid: true,
          fee_refunded:          false,
          service_categories:    [serviceCategory.trim()],
          availability_calendar: { application: applicationMeta },
        },
        select: { id: true, testing_status: true },
      })
    } else {
      profile = await tx.providerProfile.create({
        data: {
          id:                    user.id,
          testing_status:        'IN_TESTING',
          registration_fee_paid: true,
          fee_refunded:          false,
          service_categories:    [serviceCategory.trim()],
          availability_calendar: { application: applicationMeta },
          reliability_score:     1.0,
          discount_type:         'FIXED',
          contract_template_accepted: false,
        },
        select: { id: true, testing_status: true },
      })
    }

    // 4. Notify the user
    await tx.notification.create({
      data: {
        user_id:    user.id,
        type:       'SYSTEM',
        title:      'Provider application submitted',
        message:    `Your application for ${serviceCategory} services has been received. ` +
                    `A $${feeUsd.toFixed(2)} registration fee was deducted. ` +
                    `75% is refundable if you pass assessment.`,
        read:       false,
        action_url: '/dashboard/provider',
      },
    })

    return profile
  })

  return NextResponse.json(
    {
      applicationId: result.id,
      status:        'PENDING',
      message:       'Application submitted. Awaiting review.',
      feePaid:       feeUsd,
    },
    { status: 201 }
  )
}
