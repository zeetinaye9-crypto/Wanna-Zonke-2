import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import type { TransactionWithUser, DisputeWithUsers } from '@/types/prisma-relations'
import { StatCard } from '@/components/ui/StatCard'
import { Badge } from '@/components/ui/Badge'
import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Admin Dashboard — Wanna Zonke' }
export const dynamic = 'force-dynamic'

export default async function AdminDashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true, full_name: true },
  })
  if (dbUser?.role !== 'ADMIN') redirect('/')

  const [
    totalUsers,
    totalProperties,
    pendingProperties,
    totalBookings,
    activeBookings,
    openDisputes,
    pendingProviders,
    totalInquiries,
    recentTransactions,
    recentDisputes,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.property.count(),
    prisma.property.count({ where: { verification_status: 'PENDING' } }),
    prisma.booking.count(),
    prisma.booking.count({ where: { status: 'CONFIRMED' } }),
    prisma.dispute.count({ where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } } }),
    prisma.providerProfile.count({ where: { testing_status: 'IN_TESTING' } }),
    prisma.collectiveInquiry.count({ where: { status: 'OPEN' } }),
    prisma.transaction.findMany({
      take: 8,
      orderBy: { created_at: 'desc' },
      include: { user: { select: { full_name: true, role: true } } },
    }) as Promise<TransactionWithUser[]>,
    prisma.dispute.findMany({
      where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } },
      take: 5,
      orderBy: { created_at: 'desc' },
      include: {
        filer: { select: { full_name: true } },
        target: { select: { full_name: true } },
      },
    }) as Promise<DisputeWithUsers[]>,
  ])

  const DISPUTE_BADGE: Record<string, 'error' | 'gold' | 'success' | 'gray'> = {
    OPEN: 'error', UNDER_REVIEW: 'gold', RESOLVED: 'success', CLOSED: 'gray',
  }

  const TX_COLORS: Record<string, string> = {
    DEPOSIT: 'text-status-success', BOOKING_FEE: 'text-status-error',
    INVESTMENT: 'text-sac-green', REFUND: 'text-sac-gold',
    SERVICE_PAYMENT: 'text-status-error', WITHDRAWAL: 'text-status-error',
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Admin Dashboard</h1>
        <p className="text-sm text-text-secondary mt-1">
          Welcome back, {dbUser.full_name.split(' ')[0]}. Platform overview below.
        </p>
      </div>

      {/* Urgent alerts */}
      {(pendingProperties > 0 || openDisputes > 0 || pendingProviders > 0) && (
        <div className="flex flex-wrap gap-3 mb-6">
          {pendingProperties > 0 && (
            <Link href="/dashboard/admin/properties" className="flex items-center gap-2 bg-status-error/8 border border-status-error/20 rounded-xl px-3 py-2 text-xs font-semibold text-status-error hover:bg-status-error/12 transition-colors">
              🏠 {pendingProperties} propert{pendingProperties !== 1 ? 'ies' : 'y'} pending verification
            </Link>
          )}
          {openDisputes > 0 && (
            <Link href="/dashboard/admin/disputes" className="flex items-center gap-2 bg-status-error/8 border border-status-error/20 rounded-xl px-3 py-2 text-xs font-semibold text-status-error hover:bg-status-error/12 transition-colors">
              ⚠️ {openDisputes} open dispute{openDisputes !== 1 ? 's' : ''}
            </Link>
          )}
          {pendingProviders > 0 && (
            <Link href="/dashboard/admin/providers" className="flex items-center gap-2 bg-sac-gold/15 border border-sac-gold/30 rounded-xl px-3 py-2 text-xs font-semibold text-sac-green-800 hover:bg-sac-gold/20 transition-colors">
              ✂️ {pendingProviders} provider{pendingProviders !== 1 ? 's' : ''} in testing queue
            </Link>
          )}
        </div>
      )}

      {/* Platform stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total users" value={totalUsers} accent
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" /></svg>}
        />
        <StatCard label="Listed properties" value={totalProperties}
          trend={pendingProperties > 0 ? { value: `${pendingProperties} pending`, positive: false } : undefined}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18" /></svg>}
        />
        <StatCard label="Active bookings" value={activeBookings}
          trend={{ value: `${totalBookings} total`, positive: true }}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5" /></svg>}
        />
        <StatCard label="Open inquiries" value={totalInquiries}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" /></svg>}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent transactions */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-text-primary">Recent transactions</h2>
            <Link href="/dashboard/admin/transactions" className="text-xs text-sac-green hover:underline">View all →</Link>
          </div>
          <div className="glass-card divide-y divide-sac-green/8">
            {recentTransactions.length === 0 ? (
              <p className="p-4 text-sm text-text-secondary">No transactions yet.</p>
            ) : (
              recentTransactions.map(tx => (
                <div key={tx.id} className="flex items-center gap-3 p-3">
                  <div className="w-8 h-8 rounded-lg bg-sac-green/8 flex items-center justify-center shrink-0 text-sm">
                    {tx.transaction_type === 'DEPOSIT' ? '📲' : tx.transaction_type === 'BOOKING_FEE' ? '🏠' : tx.transaction_type === 'INVESTMENT' ? '📈' : tx.transaction_type === 'REFUND' ? '↩️' : '💳'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-text-primary truncate">
                      {tx.user.full_name}
                      <span className="font-normal text-text-secondary ml-1">· {tx.transaction_type.replace('_', ' ')}</span>
                    </p>
                    <p className="text-[10px] text-text-secondary">
                      {new Date(tx.created_at).toLocaleDateString('en-GB')} · {tx.user.role.toLowerCase()}
                    </p>
                  </div>
                  <span className={`text-sm font-bold shrink-0 ${TX_COLORS[tx.transaction_type] ?? 'text-text-primary'}`}>
                    {tx.transaction_type === 'DEPOSIT' || tx.transaction_type === 'REFUND' ? '+' : '−'}${Number(tx.amount).toFixed(2)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Open disputes */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-text-primary">Open disputes</h2>
            <Link href="/dashboard/admin/disputes" className="text-xs text-sac-green hover:underline">Manage →</Link>
          </div>
          {recentDisputes.length === 0 ? (
            <div className="glass-card p-6 text-center">
              <p className="text-status-success text-sm font-medium">✓ No open disputes</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentDisputes.map(d => (
                <div key={d.id} className="glass-card p-4">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="text-sm font-semibold text-text-primary">
                      {d.filer.full_name} → {d.target.full_name}
                    </p>
                    <Badge variant={DISPUTE_BADGE[d.status] ?? 'gray'}>{d.status.replace('_', ' ')}</Badge>
                  </div>
                  <p className="text-xs text-text-secondary mb-2">{d.dispute_type.replace('_', ' ')} · {new Date(d.created_at).toLocaleDateString('en-GB')}</p>
                  <p className="text-xs text-text-primary line-clamp-2">{d.description}</p>
                  <Link href={`/dashboard/admin/disputes/${d.id}`} className="text-xs text-sac-green hover:underline mt-2 inline-block font-semibold">
                    Review dispute →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick admin actions */}
      <div className="mt-8">
        <h2 className="font-semibold text-text-primary mb-4">Quick actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { href: '/dashboard/admin/properties', label: 'Verify properties', emoji: '🏠' },
            { href: '/dashboard/admin/users', label: 'Manage users', emoji: '👥' },
            { href: '/dashboard/admin/providers', label: 'Provider queue', emoji: '✂️' },
            { href: '/dashboard/admin/settings', label: 'Platform settings', emoji: '⚙️' },
          ].map(a => (
            <Link key={a.href} href={a.href} className="glass-card p-4 flex flex-col items-center gap-2 text-center hover:border-sac-green/30 hover:bg-sac-green/5 transition-all">
              <span className="text-2xl">{a.emoji}</span>
              <span className="text-xs font-medium text-text-primary">{a.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
