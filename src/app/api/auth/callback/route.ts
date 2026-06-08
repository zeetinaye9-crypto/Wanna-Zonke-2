import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'
import { ROLE_DASHBOARD } from '@/lib/auth.shared'
import type { UserRole } from '@prisma/client'

/**
 * Supabase redirects here after the user clicks the verification link in their email.
 * URL shape: /api/auth/callback?code=<exchange_code>
 *
 * After verifying, we:
 *   1. Mark user as verified in Prisma
 *   2. For students → redirect to onboarding (wallet setup prompt)
 *   3. For others → redirect to their role dashboard
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`)
  }

  const supabase = createClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/login?error=verification_failed`)
  }

  // Mark verified in our DB
  const role = data.user.user_metadata?.role as UserRole
  await prisma.user.update({
    where: { id: data.user.id },
    data: { is_verified: true },
  }).catch(() => null) // Don't fail if already updated

  // Students go to wallet onboarding first (Flow 1, step 6)
  if (role === 'STUDENT') {
    return NextResponse.redirect(`${origin}/onboarding/wallet-setup`)
  }

  const destination = ROLE_DASHBOARD[role] ?? next
  return NextResponse.redirect(`${origin}${destination}`)
}
