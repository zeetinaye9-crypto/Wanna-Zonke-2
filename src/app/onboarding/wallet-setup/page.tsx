'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/components/auth/AuthProvider'
import { useEffect } from 'react'

export default function WalletSetupPage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  // Guard: only students should land here
  useEffect(() => {
    if (!loading && (!user || user.role !== 'STUDENT')) {
      router.replace('/')
    }
  }, [user, loading, router])

  if (loading || !user) return null

  return (
    <div className="min-h-screen gradient-page flex items-center justify-center p-4">
      {/* Decorative */}
      <div className="fixed top-[-5%] right-[-5%] w-72 h-72 rounded-full bg-sac-green/5 blur-3xl pointer-events-none" />
      <div className="fixed bottom-[-5%] left-[-5%] w-96 h-96 rounded-full bg-sac-gold/8 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10 animate-fade-in">
        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-2 h-2 rounded-full bg-status-success" />
          <div className="w-2 h-2 rounded-full bg-status-success" />
          <div className="w-8 h-2 rounded-full bg-sac-green" />
          <div className="w-2 h-2 rounded-full bg-sac-green/20" />
        </div>

        <div className="glass-panel rounded-2xl p-8">
          {/* Icon */}
          <div className="w-16 h-16 rounded-2xl bg-sac-green flex items-center justify-center mb-6 shadow-green-glow">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M21 12a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
            </svg>
          </div>

          <h1 className="text-2xl font-bold text-text-primary mb-2">
            Set up your Shereni Wallet
          </h1>
          <p className="text-text-secondary text-sm mb-6">
            Your Shereni Wallet lets you pay booking fees, join collective orders, and
            receive refunds — all secured with cryptographic verification codes.
          </p>

          {/* Feature list */}
          <ul className="space-y-3 mb-8">
            {[
              { icon: '🔐', title: 'Forensic code protection', desc: 'Every payment needs a unique verification code sent to your phone' },
              { icon: '📦', title: 'Group buying power', desc: 'Pre-authorise funds to join collective cosmetics and grooming orders' },
              { icon: '↩️', title: 'Instant refunds', desc: 'Refunds go straight back to your wallet — no waiting' },
            ].map(f => (
              <li key={f.title} className="flex items-start gap-3">
                <span className="text-xl shrink-0 mt-0.5">{f.icon}</span>
                <div>
                  <p className="text-sm font-semibold text-text-primary">{f.title}</p>
                  <p className="text-xs text-text-secondary">{f.desc}</p>
                </div>
              </li>
            ))}
          </ul>

          {/* Accepted mobile money providers */}
          <div className="glass-card p-3 mb-6">
            <p className="text-xs text-text-secondary font-medium mb-2">Fund via</p>
            <div className="flex gap-2 flex-wrap">
              {['EcoCash', 'InnBucks', 'OneMoney', "O'Mari"].map(m => (
                <span key={m} className="badge badge-green text-xs">{m}</span>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              className="w-full"
              onClick={() => router.push('/dashboard/student?onboarding=wallet')}
            >
              Set up wallet now
            </Button>
            <Button
              variant="ghost"
              className="w-full text-text-secondary"
              onClick={() => router.push('/dashboard/student')}
            >
              Skip for now — set up later
            </Button>
          </div>

          <p className="text-center text-xs text-text-secondary mt-4">
            Welcome to Wanna Zonke,{' '}
            <span className="font-semibold text-text-primary">
              {user.full_name.split(' ')[0]}
            </span>! 🎉
          </p>
        </div>
      </div>
    </div>
  )
}
