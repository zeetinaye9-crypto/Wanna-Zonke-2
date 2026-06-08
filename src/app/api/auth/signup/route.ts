import { NextRequest, NextResponse } from 'next/server'
import { createUserWithProfile } from '@/lib/auth'
import { validatePassword, validateZimbabwePhone } from '@/lib/auth.shared'
import type { UserRole } from '@prisma/client'

const VALID_ROLES: UserRole[] = ['STUDENT', 'LANDOWNER', 'INVESTOR', 'PROVIDER', 'WHOLESALER']

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, full_name, phone, role, university } = body

    // ── Validation ────────────────────────────────────────────────────────────
    if (!email || !password || !full_name || !phone || !role) {
      return NextResponse.json(
        { error: 'All fields are required.' },
        { status: 400 }
      )
    }

    if (!VALID_ROLES.includes(role)) {
      return NextResponse.json({ error: 'Invalid role.' }, { status: 400 })
    }

    const passwordErrors = validatePassword(password)
    if (passwordErrors.length > 0) {
      return NextResponse.json(
        { error: 'Password is too weak.', details: passwordErrors },
        { status: 400 }
      )
    }

    if (!validateZimbabwePhone(phone)) {
      return NextResponse.json(
        { error: 'Phone number must be in Zimbabwe format: +263 XX XXX XXXX' },
        { status: 400 }
      )
    }

    if (role === 'STUDENT' && !university) {
      return NextResponse.json(
        { error: 'Please select your university.' },
        { status: 400 }
      )
    }

    // ── Create user + profile ─────────────────────────────────────────────────
    const result = await createUserWithProfile({
      email: email.toLowerCase().trim(),
      password,
      full_name: full_name.trim(),
      phone: phone.trim(),
      role,
      university: university ?? undefined,
    })

    if (result.error) {
      // Flow 1: "An account with this email already exists. Log in?"
      const isConflict = result.error.includes('already exists') ||
                         result.error.includes('already been registered')
      return NextResponse.json(
        { error: result.error },
        { status: isConflict ? 409 : 500 }
      )
    }

    return NextResponse.json(
      {
        message: 'Account created! Please check your email to verify your account.',
        userId: result.userId,
        role,
      },
      { status: 201 }
    )
  } catch {
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    )
  }
}
