'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Badge'

export default function ResetPasswordPage() {
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email) { setError('Please enter your email address.'); return }
    setLoading(true)
    setError(null)

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/api/auth/callback?next=/account/new-password`,
    })

    if (resetError) {
      setError('Failed to send reset email. Please try again.')
    } else {
      setSent(true)
    }
    setLoading(false)
  }

  if (sent) {
    return (
      <div className="text-center animate-fade-in">
        <div className="w-14 h-14 rounded-full bg-status-success/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-7 h-7 text-status-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-text-primary mb-2">Reset link sent!</h2>
        <p className="text-sm text-text-secondary mb-6">
          Check your inbox at <span className="font-semibold text-text-primary">{email}</span> for
          a password reset link.
        </p>
        <Link href="/login" className="btn-primary w-full justify-center">Back to log in</Link>
      </div>
    )
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Reset your password</h1>
        <p className="text-sm text-text-secondary mt-1">
          Enter your email and we&#39;ll send you a reset link.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <Alert variant="error">{error}</Alert>}
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
        />
        <Button type="submit" loading={loading} className="w-full">
          Send reset link
        </Button>
        <p className="text-center text-sm text-text-secondary">
          Remember your password?{' '}
          <Link href="/login" className="text-sac-green font-semibold hover:underline">Log in</Link>
        </p>
      </form>
    </>
  )
}
