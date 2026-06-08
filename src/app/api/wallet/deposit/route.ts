import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'
import { generateForensicCode, hashForensicCode, issueForensicCode, getPaymentTier } from '@/lib/forensic'

export const dynamic = 'force-dynamic'

// ── Paynow Zimbabwe integration ────────────────────────────────────────────────
// Production keys — set these in your .env / Vercel environment variables:
//   PAYNOW_INTEGRATION_ID   → from https://www.paynow.co.zw/Account/Integrations
//   PAYNOW_INTEGRATION_KEY  → from the same page
//   PAYNOW_RETURN_URL       → e.g. https://wannazonke.co.zw/wallet/return
//   PAYNOW_RESULT_URL       → e.g. https://wannazonke.co.zw/api/webhooks/paynow
//
// Replace this stub with:
//   import Paynow from 'paynow'
//   const paynow = new Paynow(
//     process.env.PAYNOW_INTEGRATION_ID!,
//     process.env.PAYNOW_INTEGRATION_KEY!
//   )
//   paynow.resultUrl   = process.env.PAYNOW_RESULT_URL!
//   paynow.returnUrl   = process.env.PAYNOW_RETURN_URL!
//
// To initiate a mobile payment:
//   const payment = paynow.createPayment(`deposit-${userId}`, userEmail)
//   payment.add('Shereni Wallet top-up', amount)
//   const response = await paynow.sendMobile(payment, phone, method) // 'ecocash'|'innbucks' etc.
//   if (response.success) { pollUrl = response.pollUrl }
// ─────────────────────────────────────────────────────────────────────────────

const VALID_METHODS = ['ecocash', 'innbucks', 'onemoney', 'omari'] as const
type DepositMethod = typeof VALID_METHODS[number]

const METHOD_LABELS: Record<DepositMethod, string> = {
  ecocash:  'EcoCash',
  innbucks: 'InnBucks',
  onemoney: 'OneMoney',
  omari:    "O'Mari",
}

/** Method → Paynow mobile gateway code (used when wiring real Paynow SDK) */
const PAYNOW_MOBILE_CODES: Record<DepositMethod, string> = {
  ecocash:  'ecocash',
  innbucks: 'innbucks',
  onemoney: 'onemoney',
  omari:    'omari',
}
// Suppress unused-variable lint warning until Paynow is wired
void PAYNOW_MOBILE_CODES

export async function POST(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // ── Parse + validate body ────────────────────────────────────────────────
  const body = await request.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })

  const { amount, method } = body as { amount?: number; method?: string }

  if (!amount || typeof amount !== 'number' || amount < 1 || amount > 1_000) {
    return NextResponse.json(
      { error: 'Amount must be between $1 and $1,000.' },
      { status: 400 }
    )
  }

  if (!method || !VALID_METHODS.includes(method as DepositMethod)) {
    return NextResponse.json(
      { error: `Method must be one of: ${VALID_METHODS.join(', ')}.` },
      { status: 400 }
    )
  }

  const depositMethod = method as DepositMethod

  // ── Load student profile ─────────────────────────────────────────────────
  const [student, userRecord] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { id: user.id } }),
    prisma.user.findUnique({ where: { id: user.id }, select: { phone: true, full_name: true } }),
  ])

  if (!student) return NextResponse.json({ error: 'Student profile required.' }, { status: 403 })
  if (!userRecord) return NextResponse.json({ error: 'User not found.' }, { status: 404 })

  // ── Generate forensic verification code ──────────────────────────────────
  const tier = getPaymentTier(amount)
  const long = tier > 1
  const plainCode = generateForensicCode(long)
  const codeHash  = await hashForensicCode(plainCode)

  // ── Create pending DEPOSIT transaction ───────────────────────────────────
  const transaction = await prisma.transaction.create({
    data: {
      user_id:          user.id,
      transaction_type: 'DEPOSIT',
      amount,
      fee:              0,
      status:           'PENDING',
      forensic_id_code: codeHash,
      payment_method:   depositMethod.toUpperCase() as 'ECOCASH' | 'INNBUCKS' | 'ONEMONEY' | 'OMARI',
      reference_id:     `DEP-${Date.now()}-${user.id.slice(0, 8).toUpperCase()}`,
      metadata: {
        tier,
        method: depositMethod,
        // paynow_poll_url: response.pollUrl  ← wire this in production
      },
    },
  })

  // ── Issue forensic code notification (Verification Center + SMS mock) ────
  await issueForensicCode({
    userId:          user.id,
    amount,
    transactionType: 'DEPOSIT',
    phone:           userRecord.phone,
    context:         `${METHOD_LABELS[depositMethod]} deposit — $${amount.toFixed(2)}`,
  })

  // ── Production: initiate Paynow mobile payment here ──────────────────────
  // const paynowResponse = await paynow.sendMobile(payment, userRecord.phone, PAYNOW_MOBILE_CODES[depositMethod])
  // if (!paynowResponse.success) { ... handle failure ... }
  // Store paynowResponse.pollUrl in transaction.metadata for webhook polling

  const methodLabel = METHOD_LABELS[depositMethod]

  return NextResponse.json({
    success:       true,
    transactionId: transaction.id,
    amount,
    method:        methodLabel,
    tier,
    // plainCode returned so the UI can display it once to the user.
    // In production this is sent via SMS only — omit from response if Paynow SMS delivers it.
    code:          plainCode,
    instructions:  `Payment of $${amount.toFixed(2)} initiated via ${methodLabel}. ` +
                   `Check your phone for the USSD prompt and approve the payment. ` +
                   `Then enter your verification code to confirm the deposit.`,
    expires_in_minutes: 15,
  })
}
