/**
 * auth.shared.ts
 * Client-safe auth utilities — no next/headers, no server-only imports.
 * Import this in client components. Server components can also import it.
 */

import type { UserRole } from '@prisma/client'

// ── Universities ──────────────────────────────────────────────────────────────
export const ZIMBABWE_UNIVERSITIES = [
  'University of Zimbabwe',
  'Midlands State University',
  'National University of Science and Technology',
  'Bindura University of Science Education',
  'Chinhoyi University of Technology',
  'Harare Institute of Technology',
  'Great Zimbabwe University',
  'Zimbabwe Ezekiel Guti University',
  'Africa University',
  'Lupane State University',
  "Women's University in Africa",
  'Zimbabwe Open University',
] as const

export type ZimbabweUniversity = typeof ZIMBABWE_UNIVERSITIES[number]

// ── Route map ─────────────────────────────────────────────────────────────────
/** Map role → home dashboard path */
export const ROLE_DASHBOARD: Record<UserRole, string> = {
  STUDENT:    '/dashboard/student',
  LANDOWNER:  '/dashboard/landowner',
  INVESTOR:   '/dashboard/investor',
  PROVIDER:   '/dashboard/provider',
  WHOLESALER: '/dashboard/wholesaler',
  ADMIN:      '/dashboard/admin',
}

// ── Validators ────────────────────────────────────────────────────────────────
/** Returns a list of unmet requirements (empty = password is valid) */
export function validatePassword(password: string): string[] {
  const errors: string[] = []
  if (password.length < 8)         errors.push('At least 8 characters')
  if (!/[A-Z]/.test(password))     errors.push('One uppercase letter')
  if (!/[a-z]/.test(password))     errors.push('One lowercase letter')
  if (!/[0-9]/.test(password))     errors.push('One number')
  return errors
}

/** Zimbabwe phone: +263 XX XXX XXXX */
export function validateZimbabwePhone(phone: string): boolean {
  return /^\+263\s?\d{2}\s?\d{3}\s?\d{4}$/.test(phone.trim())
}

/** Strip spaces → +263XXXXXXXXX */
export function normalisePhone(phone: string): string {
  return phone.replace(/\s/g, '')
}
