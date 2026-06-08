import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'
import { isCodeExpired, timeUntilExpiry, getPaymentTier } from '@/lib/forensic'

export const dynamic = 'force-dynamic'

export interface PendingCode {
  notification_id: string
  code: string
  amount: number
  tier: 1 | 2 | 3
  context: string
  tx_type: string
  expires_at: string
  created_at: string
  is_expired: boolean
  time_until_expiry: string
  /** The pending transaction_id this code was issued for, if present in metadata */
  transaction_id: string | null
}

export async function GET() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Fetch all unread CODE_GENERATED notifications for this user
  const notifications = await prisma.notification.findMany({
    where: {
      user_id: user.id,
      type:    'CODE_GENERATED',
      read:    false,
    },
    orderBy: { created_at: 'desc' },
  })

  const pendingCodes: PendingCode[] = []

  for (const notif of notifications) {
    try {
      const data = JSON.parse(notif.message) as {
        code:        string
        amount:      number
        tier:        1 | 2 | 3
        context:     string
        expires_at:  string
        tx_type:     string
        transaction_id?: string
      }

      const createdAt = notif.created_at
      const expiresAt = new Date(data.expires_at)

      pendingCodes.push({
        notification_id:   notif.id,
        code:              data.code,
        amount:            data.amount,
        tier:              data.tier ?? getPaymentTier(data.amount),
        context:           data.context,
        tx_type:           data.tx_type,
        expires_at:        expiresAt.toISOString(),
        created_at:        createdAt.toISOString(),
        is_expired:        isCodeExpired(expiresAt),
        time_until_expiry: timeUntilExpiry(expiresAt),
        transaction_id:    data.transaction_id ?? null,
      })
    } catch {
      // Skip malformed notifications
    }
  }

  return NextResponse.json({ data: { pending_codes: pendingCodes } })
}
