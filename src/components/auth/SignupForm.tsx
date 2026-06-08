'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import { Input, Select } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Badge'
import { validatePassword, ZIMBABWE_UNIVERSITIES } from '@/lib/auth.shared'
import type { UserRole } from '@prisma/client'

const ROLE_OPTIONS: { value: UserRole; label: string; description: string }[] = [
  { value: 'STUDENT',    label: '🎓 Student',            description: 'Browse housing, join collective inquiries' },
  { value: 'LANDOWNER',  label: '🏠 Landowner',           description: 'List properties, seek investment' },
  { value: 'INVESTOR',   label: '💼 Investor',            description: 'Fund property upgrades, earn ROI' },
  { value: 'PROVIDER',   label: '✂️ Service Provider',    description: 'Offer grooming services to students' },
  { value: 'WHOLESALER', label: '📦 Cosmetics Wholesaler', description: 'Fulfill bulk cosmetics orders' },
]

type Step = 'role' | 'details' | 'success'

export function SignupForm() {
  const [step, setStep] = useState<Step>('role')
  const [role, setRole] = useState<UserRole | ''>('')
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '+263 ',
    university: '',
    password: '',
    confirm_password: '',
  })
  const [errors, setErrors] = useState<Partial<typeof form & { global: string }>>({})
  const [loading, setLoading] = useState(false)

  const handleRoleSelect = (selectedRole: UserRole) => {
    setRole(selectedRole)
    setStep('details')
  }

  const handleChange = useCallback((field: keyof typeof form, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
    // Clear the field error on change
    setErrors(prev => ({ ...prev, [field]: undefined }))

    if (field === 'password') {
      // trigger checklist rerender via form state (passwordChecks derived inline)
      void validatePassword(value)
    }
  }, [])

  function validate(): boolean {
    const newErrors: typeof errors = {}

    if (!form.full_name.trim() || form.full_name.trim().length < 2)
      newErrors.full_name = 'Full name must be at least 2 characters.'
    if (!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/))
      newErrors.email = 'Please enter a valid email address.'
    if (!form.phone.match(/^\+263\s?\d{2}\s?\d{3}\s?\d{4}$/))
      newErrors.phone = 'Format: +263 XX XXX XXXX'
    if (role === 'STUDENT' && !form.university)
      newErrors.university = 'Please select your university.'

    const pwErrors = validatePassword(form.password)
    if (pwErrors.length > 0)
      newErrors.password = 'Password does not meet requirements.'
    if (form.password !== form.confirm_password)
      newErrors.confirm_password = 'Passwords do not match.'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    setErrors({})

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          full_name: form.full_name,
          phone: form.phone,
          role,
          university: role === 'STUDENT' ? form.university : undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        // Flow 1 error: "An account with this email already exists. Log in?"
        if (res.status === 409) {
          setErrors({
            email: 'An account with this email already exists.',
            global: 'already_exists',
          })
        } else {
          setErrors({ global: data.error ?? 'Something went wrong. Please try again.' })
        }
        return
      }

      setStep('success')
    } catch {
      // Flow 1 error: network failure
      setErrors({ global: 'Network error. Please check your connection and try again.' })
    } finally {
      setLoading(false)
    }
  }

  // ── Step 1: Role selection ────────────────────────────────────────────────
  if (step === 'role') {
    return (
      <div className="animate-fade-in">
        <h2 className="text-lg font-semibold text-text-primary mb-1">I am joining as…</h2>
        <p className="text-sm text-text-secondary mb-6">Choose your role to get started.</p>
        <div className="flex flex-col gap-3">
          {ROLE_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => handleRoleSelect(opt.value)}
              className="flex items-center gap-4 p-4 rounded-xl border-2 border-sac-green/10
                         bg-white/50 hover:border-sac-green/40 hover:bg-sac-green/5
                         transition-all duration-150 text-left group min-h-touch"
            >
              <div className="flex-1">
                <p className="font-semibold text-text-primary text-sm">{opt.label}</p>
                <p className="text-xs text-text-secondary mt-0.5">{opt.description}</p>
              </div>
              <svg className="w-5 h-5 text-sac-green/30 group-hover:text-sac-green transition-colors shrink-0"
                   fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-text-secondary">
          Already have an account?{' '}
          <Link href="/login" className="text-sac-green font-semibold hover:underline">
            Log in
          </Link>
        </p>
      </div>
    )
  }

  // ── Step 3: Success / check your email ───────────────────────────────────
  if (step === 'success') {
    return (
      <div className="animate-fade-in text-center">
        <div className="w-16 h-16 rounded-full bg-status-success/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-status-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-text-primary mb-2">Check your email!</h2>
        <p className="text-text-secondary text-sm mb-6">
          We sent a verification link to{' '}
          <span className="font-semibold text-text-primary">{form.email}</span>.
          Click it to activate your account.
        </p>
        <div className="glass-card p-4 text-left mb-6">
          <p className="text-xs text-text-secondary font-medium uppercase tracking-wide mb-2">What happens next</p>
          <ol className="text-sm text-text-primary space-y-1.5 list-decimal list-inside">
            <li>Click the link in your email</li>
            {role === 'STUDENT' && <li>Set up your Shereni Wallet (optional)</li>}
            <li>Start exploring Wanna Zonke</li>
          </ol>
        </div>
        <p className="text-xs text-text-secondary">
          Didn&#39;t receive it? Check your spam folder, or{' '}
          <button onClick={() => setStep('details')} className="text-sac-green font-semibold hover:underline">
            try again
          </button>
          .
        </p>
      </div>
    )
  }

  // ── Step 2: Account details form ─────────────────────────────────────────
  const selectedRole = ROLE_OPTIONS.find(r => r.value === role)

  return (
    <form onSubmit={handleSubmit} noValidate className="animate-fade-in space-y-5">
      {/* Role chip + back */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setStep('role')}
          className="p-1.5 rounded-lg hover:bg-sac-green/8 transition-colors text-sac-green"
          aria-label="Go back to role selection"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <span className="text-sm text-text-secondary">
          Signing up as{' '}
          <span className="font-semibold text-text-primary">{selectedRole?.label}</span>
        </span>
      </div>

      {/* Global error */}
      {errors.global && errors.global !== 'already_exists' && (
        <Alert variant="error">{errors.global}</Alert>
      )}

      {/* Existing account alert (Flow 1 spec) */}
      {errors.global === 'already_exists' && (
        <Alert
          variant="warning"
          title="Account already exists"
          action={
            <Link href="/login" className="text-xs font-semibold text-sac-green hover:underline whitespace-nowrap">
              Log in →
            </Link>
          }
        >
          An account with this email already exists.
        </Alert>
      )}

      <Input
        label="Full name"
        type="text"
        autoComplete="name"
        placeholder="Chiedza Nhamo"
        value={form.full_name}
        onChange={e => handleChange('full_name', e.target.value)}
        error={errors.full_name}
        required
      />

      <Input
        label="Email address"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={form.email}
        onChange={e => handleChange('email', e.target.value)}
        error={errors.email}
        required
      />

      <Input
        label="Phone number"
        type="tel"
        autoComplete="tel"
        placeholder="+263 77 123 4567"
        value={form.phone}
        onChange={e => handleChange('phone', e.target.value)}
        error={errors.phone}
        hint="Zimbabwe format: +263 XX XXX XXXX"
        required
      />

      {role === 'STUDENT' && (
        <Select
          label="University"
          value={form.university}
          onChange={e => handleChange('university', e.target.value)}
          error={errors.university}
          placeholder="Select your university…"
          required
        >
          {ZIMBABWE_UNIVERSITIES.map(uni => (
            <option key={uni} value={uni}>{uni}</option>
          ))}
        </Select>
      )}

      <div>
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          value={form.password}
          onChange={e => handleChange('password', e.target.value)}
          error={errors.password}
          required
        />
        {/* Inline password strength checklist (Flow 1 error state) */}
        {form.password.length > 0 && (
          <ul className="mt-2 space-y-1">
            {[
              { label: '8+ characters', met: form.password.length >= 8 },
              { label: 'Uppercase letter', met: /[A-Z]/.test(form.password) },
              { label: 'Lowercase letter', met: /[a-z]/.test(form.password) },
              { label: 'Number',           met: /[0-9]/.test(form.password) },
            ].map(check => (
              <li key={check.label} className={`flex items-center gap-1.5 text-xs
                ${check.met ? 'text-status-success' : 'text-text-secondary'}`}>
                <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0
                  ${check.met ? 'bg-status-success text-white' : 'bg-sac-green/10'}`}>
                  {check.met && (
                    <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </span>
                {check.label}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Input
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        placeholder="••••••••"
        value={form.confirm_password}
        onChange={e => handleChange('confirm_password', e.target.value)}
        error={errors.confirm_password}
        required
      />

      <Button type="submit" loading={loading} className="w-full">
        Create account
      </Button>

      <p className="text-center text-xs text-text-secondary">
        By signing up you agree to our{' '}
        <Link href="/terms" className="text-sac-green hover:underline">Terms</Link>
        {' '}and{' '}
        <Link href="/privacy" className="text-sac-green hover:underline">Privacy Policy</Link>.
      </p>

      <p className="text-center text-sm text-text-secondary">
        Already have an account?{' '}
        <Link href="/login" className="text-sac-green font-semibold hover:underline">
          Log in
        </Link>
      </p>
    </form>
  )
}
