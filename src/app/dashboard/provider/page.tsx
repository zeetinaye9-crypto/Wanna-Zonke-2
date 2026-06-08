import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import type { ProviderProfileFull } from '@/types/prisma-relations'
import { StatCard } from '@/components/ui/StatCard'
import { Badge } from '@/components/ui/Badge'
import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Provider Dashboard — Wanna Zonke' }

const TESTING_STATUS_CONFIG = {
  NOT_TESTED:  { label: 'Not tested',  variant: 'gray'    as const, desc: 'Register and pay the testing fee to begin.' },
  IN_TESTING:  { label: 'In testing',  variant: 'gold'    as const, desc: 'Serving your assigned test clients now.' },
  VERIFIED:    { label: 'Verified ✓',  variant: 'success' as const, desc: 'You are live and accepting bookings.' },
  FAILED:      { label: 'Not passed',  variant: 'error'   as const, desc: 'You can reapply after 30 days.' },
}

export default async function ProviderDashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await prisma.providerProfile.findUnique({
    where: { id: user.id },
    include: {
      user: true,
      evaluations: { orderBy: { created_at: 'desc' }, take: 5 },
      assigned_inquiries: {
        where: { status: { in: ['THRESHOLD_MET', 'OPEN'] } },
        orderBy: { deadline: 'asc' },
        take: 5,
      },
    },
  }) as unknown as ProviderProfileFull | null
  if (!profile) redirect('/login')

  const status = TESTING_STATUS_CONFIG[profile.testing_status]
  const score  = profile.testing_score ? Number(profile.testing_score) : null
  const relScore = Math.round(Number(profile.reliability_score) * 100)

  const avgEval = profile.evaluations.length
    ? (profile.evaluations.reduce((s, e) => s + Number(e.score), 0) / profile.evaluations.length).toFixed(1)
    : null

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Provider Dashboard</h1>
          <p className="text-sm text-text-secondary mt-1">Manage your services and bookings.</p>
        </div>
        {profile.testing_status === 'NOT_TESTED' && (
          <Link href="/dashboard/provider/testing/apply" className="btn-primary text-sm shrink-0">
            Apply for testing
          </Link>
        )}
      </div>

      {/* Testing status banner */}
      <div className={`glass-card p-4 mb-6 flex items-start gap-4
        ${profile.testing_status === 'VERIFIED' ? 'border-status-success/20 bg-status-success/5' :
          profile.testing_status === 'IN_TESTING' ? 'border-sac-gold/30 bg-sac-gold/5' :
          profile.testing_status === 'FAILED' ? 'border-status-error/20 bg-status-error/5' : ''}`}>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0
          ${profile.testing_status === 'VERIFIED' ? 'bg-status-success/10 text-status-success' :
            profile.testing_status === 'IN_TESTING' ? 'bg-sac-gold/20 text-sac-green-800' :
            profile.testing_status === 'FAILED' ? 'bg-status-error/10 text-status-error' :
            'bg-sac-green/10 text-sac-green'}`}>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
          </svg>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="font-semibold text-text-primary text-sm">Testing status</p>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <p className="text-xs text-text-secondary">{status.desc}</p>
          {score !== null && (
            <p className="text-xs font-semibold text-sac-green mt-1">Testing score: {score.toFixed(1)} / 5.0</p>
          )}
        </div>
        {profile.fee_refunded && (
          <div className="text-right shrink-0">
            <p className="text-xs text-text-secondary">Fee refunded</p>
            <p className="text-xs font-bold text-status-success">75% ✓</p>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Reliability" value={`${relScore}%`} accent
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg>}
          trend={relScore >= 90 ? { value: 'High', positive: true } : relScore < 70 ? { value: 'Low', positive: false } : undefined}
        />
        <StatCard label="Avg rating" value={avgEval ?? '—'}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" /></svg>} />
        <StatCard label="Services" value={profile.service_categories.length}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>} />
        <StatCard label="Active bookings" value={profile.assigned_inquiries.length}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5" /></svg>} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Service categories */}
        <div>
          <h2 className="font-semibold text-text-primary mb-3">My services</h2>
          <div className="glass-card p-4">
            {profile.service_categories.length === 0 ? (
              <p className="text-text-secondary text-sm">No services added yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {profile.service_categories.map(cat => (
                  <Badge key={cat} variant="green" className="capitalize">{cat.replace('_', ' ')}</Badge>
                ))}
              </div>
            )}
            <Link href="/dashboard/provider/profile" className="text-xs text-sac-green hover:underline mt-3 inline-block">
              Edit services →
            </Link>
          </div>
        </div>

        {/* Upcoming bookings */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-text-primary">Upcoming bookings</h2>
            <Link href="/dashboard/provider/bookings" className="text-xs text-sac-green hover:underline">View all →</Link>
          </div>
          {profile.assigned_inquiries.length === 0 ? (
            <div className="glass-card p-5 text-center">
              <p className="text-text-secondary text-sm">
                {profile.testing_status === 'VERIFIED'
                  ? 'No bookings yet. Students will book when they form groups.'
                  : 'Bookings available after verification.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {profile.assigned_inquiries.map(inq => (
                <div key={inq.id} className="glass-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-sm text-text-primary">{inq.title}</p>
                      <p className="text-xs text-text-secondary mt-0.5">
                        {inq.current_participants} participants · Due {new Date(inq.deadline).toLocaleDateString('en-GB')}
                      </p>
                    </div>
                    <Badge variant="gold">{inq.status.replace('_', ' ')}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
