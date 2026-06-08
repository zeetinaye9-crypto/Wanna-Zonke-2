import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import type { LandownerProfileFull } from '@/types/prisma-relations'
import { StatCard } from '@/components/ui/StatCard'
import { Badge } from '@/components/ui/Badge'
import { Alert } from '@/components/ui/Badge'
import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Landowner Dashboard — Wanna Zonke' }

export default async function LandownerDashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await prisma.landownerProfile.findUnique({
    where: { id: user.id },
    include: {
      user: true,
      properties: {
        orderBy: { created_at: 'desc' },
        take: 5,
        include: {
          bookings: { where: { status: 'CONFIRMED' }, select: { id: true } },
        },
      },
      investment_proposals: {
        orderBy: { created_at: 'desc' },
        take: 3,
        include: { property: { select: { title: true } } },
      },
    },
  }) as unknown as LandownerProfileFull | null

  if (!profile) redirect('/login')

  const totalRevenue = profile.properties.reduce((sum, p) => {
    const bookedMonths = p.bookings.length > 0 ? 1 : 0
    return sum + Number(p.monthly_rent) * bookedMonths
  }, 0)

  const PROP_STATUS_BADGE: Record<string, 'success' | 'gold' | 'gray' | 'error'> = {
    AVAILABLE:         'success',
    BOOKED:            'gold',
    UNDER_DEVELOPMENT: 'gray',
  }

  const VERIFY_BADGE: Record<string, 'success' | 'gold' | 'error'> = {
    VERIFIED: 'success',
    PENDING:  'gold',
    REJECTED: 'error',
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="flex items-start justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Landowner Dashboard</h1>
          <p className="text-sm text-text-secondary mt-1">
            Manage your properties and investment proposals.
          </p>
        </div>
        <Link href="/dashboard/landowner/properties/new" className="btn-primary text-sm shrink-0">
          + Add property
        </Link>
      </div>

      {!profile.verified && (
        <Alert variant="warning" title="Account not verified" className="mb-6">
          Your landowner account is pending admin verification. You can list properties, but they won&#39;t be visible to students until verified.
        </Alert>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total properties" value={profile.total_properties} accent
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18" /></svg>} />
        <StatCard label="Available now" value={profile.properties.filter(p => p.status === 'AVAILABLE').length}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} />
        <StatCard label="Currently booked" value={profile.properties.filter(p => p.status === 'BOOKED').length}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5" /></svg>} />
        <StatCard label="Est. monthly income" value={`$${totalRevenue.toFixed(0)}`}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75" /></svg>} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Properties list */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-text-primary">My Properties</h2>
            <Link href="/dashboard/landowner/properties" className="text-xs text-sac-green hover:underline">View all →</Link>
          </div>
          {profile.properties.length === 0 ? (
            <div className="glass-card p-6 text-center">
              <p className="text-text-secondary text-sm mb-3">No properties listed yet.</p>
              <Link href="/dashboard/landowner/properties/new" className="btn-primary text-sm px-4">List a property</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {profile.properties.map(prop => (
                <div key={prop.id} className="glass-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-text-primary truncate">{prop.title}</p>
                      <p className="text-xs text-text-secondary mt-0.5">${Number(prop.monthly_rent).toFixed(0)}/month · {prop.property_type.replace('_', ' ')}</p>
                    </div>
                    <div className="flex flex-col gap-1 items-end shrink-0">
                      <Badge variant={PROP_STATUS_BADGE[prop.status] ?? 'gray'}>
                        {prop.status.replace('_', ' ')}
                      </Badge>
                      <Badge variant={VERIFY_BADGE[prop.verification_status] ?? 'gray'} className="text-[10px]">
                        {prop.verification_status}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Investment proposals */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-text-primary">Investment Proposals</h2>
            <Link href="/dashboard/landowner/invest" className="text-xs text-sac-green hover:underline">View all →</Link>
          </div>
          {profile.investment_proposals.length === 0 ? (
            <div className="glass-card p-6 text-center">
              <p className="text-text-secondary text-sm mb-3">No investment proposals yet.</p>
              <Link href="/dashboard/landowner/invest/new" className="btn-primary text-sm px-4">Create proposal</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {profile.investment_proposals.map(proposal => (
                <div key={proposal.id} className="glass-card p-4">
                  <p className="font-medium text-sm text-text-primary">{proposal.title}</p>
                  <p className="text-xs text-text-secondary mt-0.5">{proposal.property.title}</p>
                  <div className="mt-2 progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.min(Math.round((Number(proposal.current_funding) / Number(proposal.funding_goal)) * 100), 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-text-secondary mt-1">
                    ${Number(proposal.current_funding).toFixed(0)} / ${Number(proposal.funding_goal).toFixed(0)} funded
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
