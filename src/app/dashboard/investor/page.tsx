import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import type { InvestorProfileFull } from '@/types/prisma-relations'
import { StatCard } from '@/components/ui/StatCard'
import { Badge } from '@/components/ui/Badge'
import { Alert } from '@/components/ui/Badge'
import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Investor Dashboard — Wanna Zonke' }

export default async function InvestorDashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = (await prisma.investorProfile.findUnique({
    where: { id: user.id },
    include: {
      user: true,
      investments: {
        include: {
          proposal: {
            include: { property: { select: { title: true, photos: true } } }
          }
        },
        orderBy: { created_at: 'desc' },
      },
    },
  })) as unknown as InvestorProfileFull | null

  if (!profile) redirect('/login')

  const totalReturns = profile.investments.reduce(
    (sum, inv) => sum + Number(inv.total_returns_received), 0
  )
  const totalInvested = Number(profile.total_invested)

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="flex items-start justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Investor Portfolio</h1>
          <p className="text-sm text-text-secondary mt-1">Track your investments and returns.</p>
        </div>
        <Link href="/dashboard/investor/opportunities" className="btn-primary text-sm shrink-0">
          Browse opportunities
        </Link>
      </div>

      {!profile.kyc_verified && (
        <Alert variant="warning" title="Complete KYC verification" className="mb-6">
          Upload your ID document to unlock investing.{' '}
          <Link href="/dashboard/investor/kyc" className="font-semibold underline">Complete now →</Link>
        </Alert>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total invested" value={`$${totalInvested.toFixed(0)}`} accent
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" /></svg>} />
        <StatCard label="Active investments" value={profile.active_investments}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5" /></svg>} />
        <StatCard label="Total returns" value={`$${totalReturns.toFixed(2)}`}
          trend={totalReturns > 0 ? { value: `${((totalReturns / Math.max(totalInvested, 1)) * 100).toFixed(1)}%`, positive: true } : undefined}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} />
        <StatCard label="KYC status" value={profile.kyc_verified ? 'Verified' : 'Pending'}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg>} />
      </div>

      <h2 className="font-semibold text-text-primary mb-4">Active Investments</h2>
      {profile.investments.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <p className="text-text-secondary text-sm mb-4">You haven&#39;t made any investments yet.</p>
          <Link href="/dashboard/investor/opportunities" className="btn-primary">Browse opportunities</Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {profile.investments.map(inv => {
            const pct = Math.min(
              Math.round((Number(inv.proposal.current_funding) / Number(inv.proposal.funding_goal)) * 100),
              100
            )
            return (
              <div key={inv.id} className="glass-card p-5">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <p className="font-semibold text-sm text-text-primary">{inv.proposal.title}</p>
                    <p className="text-xs text-text-secondary mt-0.5">{inv.proposal.property.title}</p>
                  </div>
                  <Badge variant={inv.roi_achieved ? 'success' : inv.status === 'ACTIVE' ? 'gold' : 'gray'}>
                    {inv.roi_achieved ? 'ROI Achieved' : inv.status}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                  <div>
                    <p className="text-xs text-text-secondary">Your investment</p>
                    <p className="font-bold text-text-primary">${Number(inv.amount).toFixed(0)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-text-secondary">Returns received</p>
                    <p className="font-bold text-status-success">${Number(inv.total_returns_received).toFixed(2)}</p>
                  </div>
                </div>
                <p className="text-xs text-text-secondary mb-1">
                  Project funding: {pct}%
                </p>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-text-secondary mt-1">
                  Projected ROI: {Number(inv.proposal.projected_roi_percent).toFixed(1)}%
                </p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
