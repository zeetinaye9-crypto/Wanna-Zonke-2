'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Badge'
import { useAuth } from '@/components/auth/AuthProvider'

const ERROR_MESSAGES: Record<string, string> = {
  verification_failed: 'Email verification failed. The link may have expired — please sign up again.',
  missing_code:        'Invalid verification link. Please check your email.',
  session_expired:     'Your session expired. Please log in again.',
}

export function LoginForm() {
  const { signIn } = useAuth()
  const searchParams = useSearchParams()
  const urlError = searchParams.get('error')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !password) {
      setError('Please enter your email and password.')
      return
    }
    setLoading(true)
    setError(null)
    const { error: signInError } = await signIn(email, password)
    if (signInError) {
      setError(
        signInError.includes('Invalid login') || signInError.includes('credentials')
          ? 'Incorrect email or password. Please try again.'
          : signInError
      )
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 animate-fade-in">
      {/* URL-carried errors (e.g. verification_failed from callback) */}
      {urlError && ERROR_MESSAGES[urlError] && (
        <Alert variant="error">{ERROR_MESSAGES[urlError]}</Alert>
      )}

      {error && <Alert variant="error">{error}</Alert>}

      <Input
        label="Email address"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={e => { setEmail(e.target.value); setError(null) }}
        required
      />

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="label !mb-0" htmlFor="password">Password</label>
          <Link href="/reset-password" className="text-xs text-sac-green hover:underline">
            Forgot password?
          </Link>
        </div>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={e => { setPassword(e.target.value); setError(null) }}
          className="input"
          required
        />
      </div>

      <Button type="submit" loading={loading} className="w-full">
        Log in
      </Button>

      <p className="text-center text-sm text-text-secondary">
        Don&#39;t have an account?{' '}
        <Link href="/signup" className="text-sac-green font-semibold hover:underline">
          Sign up
        </Link>
      </p>
    </form>
  )
}
