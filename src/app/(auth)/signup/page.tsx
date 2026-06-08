import type { Metadata } from 'next'
import { SignupForm } from '@/components/auth/SignupForm'

export const metadata: Metadata = { title: 'Sign Up — Wanna Zonke' }

export default function SignupPage() {
  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Create your account</h1>
        <p className="text-sm text-text-secondary mt-1">
          Join thousands of students using Wanna Zonke.
        </p>
      </div>
      <SignupForm />
    </>
  )
}
