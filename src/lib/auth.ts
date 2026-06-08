/**
 * auth.ts  — SERVER ONLY
 * Contains functions that call Supabase Admin API and Prisma.
 * Do NOT import this in client components — use auth.shared.ts instead.
 */

import { createAdminClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'
import type { UserRole } from '@prisma/client'
import { normalisePhone } from '@/lib/auth.shared'

// Re-export shared constants so server code has one import point
export { ROLE_DASHBOARD, ZIMBABWE_UNIVERSITIES, validatePassword,
         validateZimbabwePhone, normalisePhone } from '@/lib/auth.shared'

// ── User creation ─────────────────────────────────────────────────────────────
export async function createUserWithProfile(data: {
  email: string
  password: string
  full_name: string
  phone: string
  role: UserRole
  university?: string
}) {
  const supabaseAdmin = createAdminClient()

  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: data.email,
    password: data.password,
    email_confirm: false,
    user_metadata: {
      full_name: data.full_name,
      role: data.role,
      phone: data.phone,
    },
  })

  if (authError || !authData.user) {
    return { error: authError?.message ?? 'Failed to create account' }
  }

  const supabaseUserId = authData.user.id

  try {
    const prismaUser = await prisma.user.create({
      data: {
        id: supabaseUserId,
        email: data.email,
        phone: normalisePhone(data.phone),
        full_name: data.full_name,
        role: data.role,
        university: data.university ?? null,
        password_hash: '[managed-by-supabase]',
        is_verified: false,
      },
    })

    await createRoleProfile(prismaUser.id, data.role)
    return { userId: supabaseUserId, error: null }
  } catch (dbError: unknown) {
    await supabaseAdmin.auth.admin.deleteUser(supabaseUserId)
    const message = dbError instanceof Error ? dbError.message : ''
    if (message.includes('Unique constraint')) {
      return { error: 'An account with this email or phone already exists.' }
    }
    return { error: 'Failed to set up your profile. Please try again.' }
  }
}

async function createRoleProfile(userId: string, role: UserRole) {
  switch (role) {
    case 'STUDENT':
      await prisma.studentProfile.create({
        data: { id: userId, wallet_balance: 0, total_bookings: 0, joined_inquiries: 0 },
      })
      break
    case 'LANDOWNER':
      await prisma.landownerProfile.create({
        data: { id: userId, id_number: '', total_properties: 0, verified: false },
      })
      break
    case 'INVESTOR':
      await prisma.investorProfile.create({
        data: { id: userId, kyc_verified: false, total_invested: 0, active_investments: 0 },
      })
      break
    case 'PROVIDER':
      await prisma.providerProfile.create({
        data: {
          id: userId,
          service_categories: [],
          testing_status: 'NOT_TESTED',
          registration_fee_paid: false,
          fee_refunded: false,
          reliability_score: 1.0,
          discount_type: 'FIXED',
          allows_negotiation: false,
          availability_calendar: {},
          contract_template_accepted: false,
        },
      })
      break
    case 'WHOLESALER':
      await prisma.wholesalerProfile.create({
        data: {
          id: userId,
          business_name: '',
          product_categories: [],
          verified: false,
          fulfillment_rating: 5.0,
          wallet_balance: 0,
        },
      })
      break
    case 'ADMIN':
      await prisma.adminProfile.create({
        data: { id: userId, admin_level: 'SUPPORT', permissions: {} },
      })
      break
  }
}

export async function getUserWithProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: {
      student_profile:    true,
      landowner_profile:  true,
      investor_profile:   true,
      provider_profile:   true,
      wholesaler_profile: true,
      admin_profile:      true,
    },
  })
}
