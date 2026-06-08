import type { Metadata } from 'next'
import { Suspense } from 'react'
import { LoginForm } from '@/components/auth/LoginForm'

export const metadata: Metadata = { title: 'Log In — Wanna Zonke' }

export default function LoginPage() {
  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Welcome back</h1>
        <p className="text-sm text-text-secondary mt-1">
          Log in to your Wanna Zonke account.
        </p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  )
}
