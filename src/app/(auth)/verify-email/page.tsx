import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Verify Email — Wanna Zonke' }

export default function VerifyEmailPage() {
  return (
    <div className="text-center animate-fade-in">
      <div className="w-16 h-16 rounded-full bg-sac-green/10 flex items-center justify-center mx-auto mb-5">
        <svg className="w-8 h-8 text-sac-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
        </svg>
      </div>

      <h1 className="text-2xl font-bold text-text-primary mb-2">Check your inbox</h1>
      <p className="text-text-secondary text-sm mb-6">
        We&#39;ve sent you a verification link. Click it to activate your account and get started.
      </p>

      <div className="glass-card p-4 mb-6 text-left">
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">
          Didn&#39;t receive the email?
        </p>
        <ul className="space-y-2 text-sm text-text-primary">
          <li className="flex items-start gap-2">
            <span className="text-sac-green font-bold shrink-0">1.</span>
            Check your spam or junk folder
          </li>
          <li className="flex items-start gap-2">
            <span className="text-sac-green font-bold shrink-0">2.</span>
            Make sure you used the correct email address
          </li>
          <li className="flex items-start gap-2">
            <span className="text-sac-green font-bold shrink-0">3.</span>
            Wait a few minutes — emails can take up to 5 minutes
          </li>
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <Link href="/login" className="btn-secondary w-full justify-center">
          Back to log in
        </Link>
        <Link href="/signup" className="btn-ghost w-full justify-center text-sm">
          Sign up with a different email
        </Link>
      </div>
    </div>
  )
}
