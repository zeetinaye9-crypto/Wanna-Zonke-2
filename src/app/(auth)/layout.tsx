import type { ReactNode } from 'react'
import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Wanna Zonke — Sign in',
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen gradient-page flex flex-col items-center justify-center p-4">
      {/* Decorative orbs */}
      <div className="fixed top-[-10%] right-[-5%] w-80 h-80 rounded-full bg-sac-green/5 blur-3xl pointer-events-none" aria-hidden />
      <div className="fixed bottom-[-10%] left-[-5%] w-96 h-96 rounded-full bg-sac-gold/10 blur-3xl pointer-events-none" aria-hidden />

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 mb-8 group w-fit mx-auto">
          <div className="w-10 h-10 rounded-xl bg-sac-green flex items-center justify-center shadow-green-glow group-hover:scale-105 transition-transform">
            <span className="text-white font-bold text-lg leading-none">W</span>
          </div>
          <div>
            <p className="font-bold text-text-primary leading-tight">Wanna Zonke</p>
            <p className="text-[10px] text-text-secondary tracking-wider uppercase">Student Economy Platform</p>
          </div>
        </Link>

        {/* Glass card */}
        <div className="glass-panel rounded-2xl p-8">
          {children}
        </div>
      </div>
    </div>
  )
}
